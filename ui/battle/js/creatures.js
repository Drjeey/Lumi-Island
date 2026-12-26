// The creature fighters' bodies. They share buildLumi's interface (root, animate, snap, tuck), so the rest of
// the game does not care which it is drawing. +Z is forward, metres, the root on the floor.
import { buildLumi } from './lumi-model.js';
import { buildDragon } from './dragon/dragon.js';
import { rim as hideRim } from './dragon/hide.js';
import { chunk, surface, painted, fbm, cells, random, rgb, blend, weld } from './textures.js';
import { buildColossus } from './colossus-view.js';
import { buildSerpent } from './serpent-view.js';

const THREE = window.THREE;
const PI = Math.PI, TAU = PI * 2;
const mat = (color, roughness = 0.75, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; return o; };
const group = (x = 0, y = 0, z = 0, ...children) => { const g = new THREE.Group(); g.position.set(x, y, z); if (children.length) g.add(...children); return g; };
const clamp01 = v => Math.max(0, Math.min(1, v));

// Any fighter's body
export function buildFighter(def, look) {
    if (def.fixed) {  // too big to be a fighter's body: a small statue, for its picture. The fight draws it itself
        const root = new THREE.Group(), giant = (def.id === 'serpent' ? buildSerpent() : buildColossus()).root;
        giant.scale.setScalar(0.22);
        giant.position.z = 11.8 * 0.22;
        root.add(giant);
        return { root, animate() {}, snap() {}, tuck() {} };
    }
    const make = { gargoyle, dragon, abyss, warden }[def.id];
    return make ? creature(def, make(def)) : buildLumi(def, look);
}

// Lets go of a body that is finished with. Materials are not disposed, only dropped: their shaders stay built
export function freeFighter(root) {
    root.traverse(o => {
        if (o.geometry) o.geometry.dispose();
        if (o.skeleton) o.skeleton.dispose();
        if (o.isInstancedMesh) o.dispose();
        for (const material of [].concat(o.material || [])) for (const value of Object.values(material)) if (value && value.isTexture) value.dispose();
    });
}

// Each part that casts a shadow is drawn a second time, and the shadow of a horn or a claw is hardly seen on the
// floor, so only the big shapes cast
function lightShadows(root) {
    const scale = new THREE.Vector3();
    root.updateMatrixWorld(true);
    root.traverse(o => {
        if (!o.isMesh || !o.castShadow) return;
        if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
        if (o.isInstancedMesh || o.geometry.boundingSphere.radius * o.getWorldScale(scale).x < 0.3) o.castShadow = false;
    });
}

// What every creature shows the same way: guard, ice, snare, shield, dizzy stars. `body` does the rest
function creature(def, body) {
    const root = new THREE.Group(), turn = new THREE.Group(), size = def.body.radius;
    root.add(turn); turn.add(body.root);
    lightShadows(body.root);
    const mid = def.body.chest;
    const see = (color, opacity, extra = {}) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, ...extra });
    const shield = new THREE.Mesh(new THREE.SphereGeometry(size * 2, 24, 18), see(def.glow, 0.2, { blending: THREE.AdditiveBlending }));
    const ice = mesh(new THREE.IcosahedronGeometry(size * 1.9, 0), mat(0xBDEBFF, 0.15, { transparent: true, opacity: 0.5, metalness: 0.1 }));
    const bubble = new THREE.Mesh(new THREE.IcosahedronGeometry(size * 2.1, 1), see(def.glow, 0.45, { wireframe: true }));
    const vines = group(0, 0, 0);
    for (const [y, tip] of [[-0.4, 0.45], [0.05, -0.3], [0.45, 0.2]]) { const v = mesh(new THREE.TorusGeometry(size * 1.5, 0.08, 8, 40), mat(0x3E8E45), 0, mid + y, 0); v.rotation.set(PI / 2 + tip * 0.6, tip * 0.4, 0); vines.add(v); }
    const stars = group(0, def.body.head - 0.45, 0);
    for (let i = 0; i < 5; i++) stars.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.12), new THREE.MeshBasicMaterial({ color: 0xFFE97A })));
    shield.position.y = ice.position.y = bubble.position.y = mid;
    turn.add(shield, ice, bubble, vines, stars);
    let yaw = 0, rate = 0;

    function animate(view, dt, time) {
        const before = yaw;
        yaw += Math.atan2(Math.sin(view.face - yaw), Math.cos(view.face - yaw)) * (1 - Math.pow(1e-6, dt));
        rate += ((yaw - before) / Math.max(dt, 1e-3) - rate) * Math.min(1, dt * 8);
        turn.rotation.y = yaw;
        body.animate(view, dt, time, rate);
        const rooted = view.state === 'frozen' && view.holdKind === 'root';
        shield.visible = view.state === 'block';
        if (shield.visible) shield.scale.setScalar(0.75 + 0.25 * Math.max(0, view.guard) / 100);
        ice.visible = view.state === 'frozen' && !rooted;
        vines.visible = rooted;
        bubble.visible = view.shield > 0;
        bubble.rotation.y = time * 0.8;
        stars.visible = view.state === 'stun' || view.state === 'ko';
        stars.children.forEach((s, i) => { const a = time * 4 + i / 5 * TAU; s.position.set(Math.cos(a) * 0.7, Math.sin(time * 6 + i) * 0.08, Math.sin(a) * 0.7); s.rotation.y = a * 2; });
    }
    return { root, animate, snap(face) { yaw = face; }, tuck() {} };
}

// The Gate Warden: a tall stone guardian in verdigris armour, with a door for a shield and a long stone hammer
function warden(def) {
    const { m: stone, glow } = cracked(0x5B6572, def.accent);
    const plate = outlined(new THREE.MeshStandardMaterial({ color: 0x3E7A70, map: skins().stone.map, normalMap: skins().stone.normalMap, roughness: 0.45, metalness: 0.55, flatShading: true }), 0xBFEFE4, 0.4);
    const dark = outlined(mat(0x23272F, 0.7, { map: skins().stone.map, normalMap: skins().stone.normalMap, flatShading: true }), 0x7FA8C8, 0.4);
    const gold = mat(0xC9A050, 0.35, { metalness: 0.7, flatShading: true });
    const light = new THREE.MeshBasicMaterial({ color: def.glow });
    let seed = 41;
    const rock = (sx, sy, sz, material, x = 0, y = 0, z = 0, o = {}) => mesh(chunk(sx, sy, sz, { seed: seed++, ...o }), material, x, y, z);
    const root = new THREE.Group(), hips = group(0, 1.55, 0), chest = group(0, 0.5, 0), head = group(0, 1.15, 0.08);
    root.add(hips); hips.add(chest); chest.add(head);
    // a narrow waist under a very broad breastplate, and a hanging skirt of slats
    hips.add(rock(0.45, 0.28, 0.36, dark), rock(0.5, 0.09, 0.4, gold, 0, 0.2, 0));
    for (let i = -2; i <= 2; i++) hips.add(rock(0.11, 0.42 - Math.abs(i) * 0.05, 0.06, i % 2 ? plate : dark, i * 0.2, -0.42, 0.34 - Math.abs(i) * 0.03, { square: 1 }));
    chest.add(rock(0.5, 0.3, 0.38, stone, 0, 0.05, 0), rock(0.82, 0.45, 0.46, plate, 0, 0.55, 0.02), rock(0.6, 0.2, 0.5, dark, 0, 0.98, -0.04), rock(0.1, 0.5, 0.1, gold, 0, 0.52, 0.46, { square: 1 }));
    const heart = mesh(new THREE.OctahedronGeometry(0.19), light, 0, 0.6, 0.55); heart.scale.z = 0.5; chest.add(heart);
    const aura = puff(def.glow, 0.9, 0.6); aura.position.set(0, 0.6, 0.62); chest.add(aura);
    // a tall helm with a single slit, and a crest like the arch of a gate
    head.add(rock(0.3, 0.36, 0.32, plate, 0, 0.1, 0, { square: 0.7 }), rock(0.34, 0.08, 0.36, gold, 0, 0.3, 0, { square: 1 }), rock(0.22, 0.14, 0.2, dark, 0, -0.2, 0.08));
    const slit = mesh(new THREE.BoxGeometry(0.34, 0.055, 0.05), light, 0, 0.1, 0.34); head.add(slit);
    const slitGlow = puff(def.glow, 0.7, 0.55); slitGlow.position.set(0, 0.1, 0.42); head.add(slitGlow);
    const crest = mesh(new THREE.TorusGeometry(0.42, 0.06, 6, 24, PI), gold, 0, 0.36, -0.05); head.add(crest);
    for (let i = -2; i <= 2; i++) head.add(rock(0.045, 0.14, 0.045, gold, Math.sin(i * 0.55) * 0.42, 0.36 + Math.cos(i * 0.55) * 0.5, -0.05));
    const arms = [-1, 1].map(s => {
        const shoulder = group(s * 1.0, 0.78, 0), elbow = group(s * 0.08, -0.66, 0);
        shoulder.add(rock(0.44, 0.32, 0.42, plate, s * 0.1, 0.12, 0), rock(0.3, 0.14, 0.3, gold, s * 0.16, 0.38, 0), rock(0.2, 0.34, 0.2, stone, s * 0.04, -0.3, 0), elbow);
        elbow.add(rock(0.25, 0.38, 0.27, stone, 0, -0.34, 0.03), rock(0.29, 0.13, 0.31, plate, 0, -0.55, 0.04), rock(0.22, 0.2, 0.24, dark, 0, -0.82, 0.06));
        chest.add(shoulder);
        return { shoulder, elbow, s };
    });
    // the shield on its left arm: an old door, banded and carved
    const shield = group(0.14, -0.55, 0.36);
    const door = rock(0.68, 1.02, 0.12, plate, 0, 0, 0, { square: 1, rough: 0.12 });
    shield.add(door, rock(0.74, 0.08, 0.15, gold, 0, 0.62, 0, { square: 1 }), rock(0.74, 0.08, 0.15, gold, 0, -0.62, 0, { square: 1 }), rock(0.07, 1.05, 0.15, gold, 0, 0, 0, { square: 1 }));
    const stud = mesh(new THREE.OctahedronGeometry(0.24), light, 0, 0, 0.17); stud.scale.z = 0.45; shield.add(stud);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.0), new THREE.MeshBasicMaterial({ map: skins().runes[0], transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    sign.position.z = 0.19; shield.add(sign);
    arms[1].elbow.add(shield);
    // the hammer in its right hand
    const hammer = group(0, -0.86, 0.1);
    const haft = mesh(new THREE.CylinderGeometry(0.075, 0.09, 1.9, 8), dark, 0, 0, 0.55); haft.rotation.x = PI / 2;
    hammer.add(haft, rock(0.3, 0.3, 0.42, stone, 0, 0, 1.55, { square: 1 }), rock(0.34, 0.34, 0.09, gold, 0, 0, 1.3, { square: 1 }), rock(0.34, 0.34, 0.09, gold, 0, 0, 1.8, { square: 1 }));
    arms[0].elbow.add(hammer);
    const legs = [-1, 1].map(s => {
        const hip = group(s * 0.42, -0.1, 0), shin = group(s * 0.03, -0.7, 0.05);
        hip.add(rock(0.27, 0.38, 0.28, stone, 0, -0.32, 0), shin);
        shin.add(rock(0.2, 0.16, 0.2, gold, 0, 0.02, 0.14), rock(0.24, 0.36, 0.26, plate, 0, -0.33, 0.02), rock(0.3, 0.13, 0.42, dark, 0, -0.73, 0.1));
        hips.add(hip);
        return { hip, shin, s };
    });
    const pose = easing({ drop: 0, lean: 0.08, twist: 0, headX: 0, armR: -0.2, armL: -0.35, out: 0.12, elbowR: -0.4, elbowL: -0.9, legX: 0, shin: 0 });
    let gait = 0;
    const joints = [];
    root.traverse(o => { if (!o.isMesh) joints.push(o); });
    for (const o of joints) weld(o);
    function animate(view, dt, time) {
        const speed = Math.hypot(view.vel.x, view.vel.z), moving = view.state === 'free' && speed > 0.6, breath = Math.sin(time * 1.2);
        gait += dt * (moving ? 1.2 + speed * 1.2 : 0);
        const want = { drop: breath * 0.02, lean: 0.08 + breath * 0.015, twist: 0, headX: 0, armR: -0.2, armL: -0.35, out: 0.12, elbowR: -0.4, elbowL: -0.9, legX: 0, shin: 0 };
        const m = view.state === 'attack' ? view.move : null, winding = !!m && view.t < m.windup, key = m ? m.key : '';
        let glowing = 0.8 + breath * 0.2, k = 0.0006;
        if (moving) { want.drop = Math.abs(Math.sin(gait)) * 0.09; want.lean = 0.16; want.twist = Math.sin(gait) * 0.08; }
        if (m) {
            const u = winding ? view.t / m.windup : 1;
            glowing = winding ? 0.9 + u * 1.4 : 1.6;
            k = winding ? 0.001 : 1e-9;  // winds up slowly enough to read, strikes all at once
            if (key === 'swipe') Object.assign(want, winding ? { twist: 0.9, armL: -1.1, out: 0.7, elbowL: -1.3, lean: 0.12 } : { twist: -1.0, armL: -1.5, out: 0.5, elbowL: -0.2, lean: 0.25 });
            else if (key === 'bash') Object.assign(want, winding ? { armR: -3.0, elbowR: -0.5, lean: -0.22, drop: 0.1 } : { armR: -0.95, elbowR: -0.1, lean: 0.6, drop: -0.3, legX: -0.35, shin: 0.6 });
            else if (key === 'charge') Object.assign(want, winding ? { lean: 0.5, drop: -0.35, armL: -1.2, elbowL: -1.4, legX: -0.5, shin: 0.9 } : { lean: 0.65, drop: -0.15, armL: -1.55, elbowL: -1.0, legX: Math.sin(time * 18) * 0.7, shin: 0.4 });
            else if (key === 'quake') Object.assign(want, winding ? { armR: -2.9, armL: -2.6, out: 0.35, elbowR: -0.3, elbowL: -0.5, lean: -0.25, drop: 0.2 } : { armR: -0.8, armL: -0.9, lean: 0.75, drop: -0.55, legX: -0.7, shin: 1.2 });
            else if (key === 'throw') Object.assign(want, winding ? { twist: 1.1, armL: -1.4, out: 0.9, elbowL: -1.1 } : view.t < m.windup + m.active ? { twist: -0.7, armL: -1.6, out: 0.15, elbowL: -0.1, lean: 0.2 } : { twist: -0.2, armL: -0.8 });
            else if (key === 'leap') Object.assign(want, winding ? { drop: -0.6, lean: 0.45, legX: -0.8, shin: 1.4, armR: 0.3, armL: 0.2 } : view.grounded && view.t > m.windup + 6 ? { drop: -0.6, lean: 0.7, armR: -0.8, armL: -0.9, legX: -0.7, shin: 1.2 } : { armR: -2.8, armL: -2.4, lean: 0.2, legX: -0.9, shin: 1.3 });
        }
        if (view.state === 'stagger') { Object.assign(want, { drop: -0.72, lean: 0.55, headX: 0.45 + Math.sin(time * 3) * 0.06, armR: -0.5, armL: 0.05, elbowR: -0.2, elbowL: -0.3, legX: -0.9, shin: 1.7, twist: Math.sin(time * 2) * 0.05 }); glowing = 0.35 + Math.sin(time * 9) * 0.3; }
        if (view.state === 'ko') { Object.assign(want, { drop: -1.05, lean: 0.95, headX: 0.6, armR: -0.2, armL: -0.1, out: 0.5, legX: -1.3, shin: 2.1 }); glowing = 0.08; k = 0.02; }
        if (view.won) Object.assign(want, { armR: -0.6, elbowR: -0.1, lean: -0.05, headX: -0.15 });
        const n = pose(want, 1 - Math.pow(k, dt));
        hips.position.y = 1.55 + n.drop;
        chest.rotation.set(n.lean, n.twist, 0);
        head.rotation.set(n.headX - n.lean * 0.5, -n.twist * 0.7, 0);
        const stride = moving ? Math.sin(gait) : 0;
        arms[0].shoulder.rotation.set(n.armR + stride * 0.3, 0, -n.out);
        arms[1].shoulder.rotation.set(n.armL - stride * 0.2, 0, n.out);
        arms[0].elbow.rotation.x = n.elbowR;
        arms[1].elbow.rotation.x = n.elbowL;
        legs.forEach(l => { const s = stride * l.s; l.hip.rotation.x = n.legX * (l.s > 0 && view.state === 'stagger' ? 0.3 : 1) + s * 0.5; l.shin.rotation.x = n.shin + Math.max(0, -s) * 0.6; });
        shield.visible = !view.away;
        const hot = Math.max(0.1, glowing) * (view.hurtFlash > 0 ? 1.8 : 1);
        light.color.setHex(def.glow).multiplyScalar(Math.min(1.5, hot));
        aura.material.opacity = slitGlow.material.opacity = Math.min(1, hot * 0.5);
        glow.value = hot;
    }
    return { root, animate };
}

// Where a move stands: winding up (u 0 to 1), striking (s 0 to 1) or recovering
function phase(view) {
    const m = view.state === 'attack' ? view.move : null;
    if (!m) return { move: null, u: 0, s: 0, winding: false, striking: false };
    const winding = view.t < m.windup, striking = !winding && view.t < m.windup + m.active;
    return { move: m, winding, striking, u: winding ? view.t / m.windup : 1, s: winding ? 0 : clamp01((view.t - m.windup) / m.active) };
}
// Eases every number of a pose toward what is asked, so nothing snaps
function easing(start) {
    const now = { ...start };
    return (want, k) => { for (const key in want) now[key] += (want[key] - now[key]) * k; return now; };
}

// --- shared surfaces, painted once ---------------------------------------------------------------------------
let kept = null;
function skins() {
    if (kept) return kept;
    const stone = surface(256, (u, v) => {
        const big = fbm(u * 6, v * 6, 6), fine = fbm(u * 40, v * 40, 40, 2), pit = cells(u * 14, v * 14, 14), crack = 1 - Math.min(1, cells(u * 5 + big * 0.8, v * 5 + big * 0.8, 5).edge * 14);
        const shade = 168 + (big - 0.5) * 150 + (fine - 0.5) * 80 - crack * 60;
        return { c: [shade, shade * 0.98, shade * 1.02], h: big * 0.8 + fine * 0.35 + Math.min(1, pit.near * 1.4) * 0.25 - crack * 0.5 };
    }, { depth: 5 });
    const flesh = surface(256, (u, v) => {
        const big = fbm(u * 5, v * 5, 5), pore = cells(u * 22, v * 22, 22), fold = Math.abs(fbm(u * 9 + big * 2, v * 9, 9, 3) - 0.5) * 2;
        const shade = 180 + (big - 0.5) * 130 - (1 - Math.min(1, fold * 5)) * 55 + (pore.id - 0.5) * 30;
        return { c: [shade, shade * 0.96, shade], h: Math.min(1, pore.near * 1.5) * 0.3 + Math.min(1, fold * 3) * 0.6 + big * 0.4 };
    }, { depth: 3 });
    const glow = painted(64, 64, (x, w) => {
        const g = x.createRadialGradient(w / 2, w / 2, 1, w / 2, w / 2, w / 2);
        g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = g; x.fillRect(0, 0, w, w);
    });
    const r = random(31);
    // carved signs: a ring, an eye at its heart and a few straight strokes
    const runes = [0, 1, 2].map(() => painted(128, 128, x => {
        x.strokeStyle = '#FFD27A'; x.lineWidth = 5; x.lineCap = 'round'; x.shadowColor = '#FF9A2A'; x.shadowBlur = 9;
        x.beginPath(); x.arc(64, 64, 34, 0.4 + r(), 5.6 + r()); x.stroke();
        x.beginPath(); x.moveTo(44, 64); x.quadraticCurveTo(64, 44, 84, 64); x.quadraticCurveTo(64, 84, 44, 64); x.stroke();
        x.beginPath(); x.arc(64, 64, 6, 0, TAU); x.stroke();
        for (let i = 0; i < 5; i++) { const a = r() * TAU; x.beginPath(); x.moveTo(64 + Math.cos(a) * 42, 64 + Math.sin(a) * 42); x.lineTo(64 + Math.cos(a) * 56, 64 + Math.sin(a) * 56); x.lineTo(64 + Math.cos(a + 0.22) * 52, 64 + Math.sin(a + 0.22) * 52); x.stroke(); }
    }));
    return (kept = { stone, flesh, glow, runes });
}
const puff = (color, size, opacity = 1) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: skins().glow, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(size); return s; };
// A light round the outline, so a dark body stands out from the ground
function outlined(material, color, strength, extraCompile) {
    const light = { value: new THREE.Color(color) };
    material.onBeforeCompile = shader => {
        if (extraCompile) extraCompile(shader);
        shader.uniforms.uOutline = light;
        shader.fragmentShader = 'uniform vec3 uOutline;\n' + shader.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>
 gl_FragColor.rgb += uOutline * pow(1.0 - clamp(abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0), 2.5) * ${strength.toFixed(2)};`);
    };
    material.customProgramCacheKey = () => `outline${strength}${extraCompile ? 'x' : ''}`;
    return material;
}

// --- the gargoyle: a hunched golem of black stone, plates held apart by the light inside -------------------------
function cracked(color, light) {
    const glow = { value: 1 }, stone = { value: 0 }, tex = skins().stone;
    const m = new THREE.MeshStandardMaterial({ color, map: tex.map, normalMap: tex.normalMap, roughness: 0.72, metalness: 0.18, flatShading: true });
    outlined(m, 0x8FA0D8, 0.55, shader => {
        Object.assign(shader.uniforms, { uGlow: glow, uStone: stone, uLight: { value: new THREE.Color(light) } });
        shader.vertexShader = 'varying vec3 vObj;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vObj = position;');
        shader.fragmentShader = `varying vec3 vObj; uniform float uGlow; uniform float uStone; uniform vec3 uLight;
vec3 spot(vec3 c) { return fract(sin(vec3(dot(c, vec3(127.1, 311.7, 74.7)), dot(c, vec3(269.5, 183.3, 246.1)), dot(c, vec3(113.5, 271.9, 124.6)))) * 43758.5453); }
` + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
 vec3 q = vObj * 4.2, base = floor(q - 0.5); float near = 8.0, next = 8.0;
 for (int k = 0; k < 2; k++) for (int j = 0; j < 2; j++) for (int i = 0; i < 2; i++) { vec3 c = base + vec3(float(i), float(j), float(k)); float d = length(c + 0.25 + spot(c) * 0.5 - q); if (d < near) { next = near; near = d; } else if (d < next) next = d; }
 float seam = 1.0 - smoothstep(0.012, 0.075, next - near);
 float where = smoothstep(-0.05, 0.45, sin(q.x * 0.7 + 1.7) * sin(q.y * 0.8 + 0.4) + sin(q.z * 0.9) * 0.5);
 diffuseColor.rgb *= 1.0 - 0.6 * seam;
 diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.6, 0.62, 0.66), uStone * 0.75);`)
            .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += uLight * seam * where * uGlow * (1.0 - uStone) * 1.25;');
    });
    return { m, glow, stone };
}

// A tuft of creeper: little leaves scattered over a patch
function moss(parent, x, y, z, spread, count, seed) {
    const r = random(seed), leaf = new THREE.CircleGeometry(0.055, 5), m = mat(0x5E8F38, 0.8, { side: THREE.DoubleSide, emissive: 0x16280A }), tuft = new THREE.InstancedMesh(leaf, m, count);
    const o = new THREE.Object3D(), tint = new THREE.Color();
    for (let i = 0; i < count; i++) {
        const a = r() * TAU, d = Math.sqrt(r()) * spread;
        o.position.set(x + Math.cos(a) * d, y + (1 - d / spread) * 0.12 + (r() - 0.5) * 0.08, z + Math.sin(a) * d * 0.8);
        o.rotation.set(-PI / 2 + (r() - 0.5) * 1.6, (r() - 0.5) * 1.6, r() * TAU);
        o.scale.set(0.7 + r() * 0.8, 1.1 + r(), 1);
        o.updateMatrix();
        tuft.setMatrixAt(i, o.matrix);
        tuft.setColorAt(i, tint.setHSL(0.23 + r() * 0.07, 0.55, 0.28 + r() * 0.24));
    }
    m.color.setHex(0xffffff);
    parent.add(tuft);
}

function gargoyle(def) {
    const { m: stone, glow, stone: hard } = cracked(0x4A4654, def.accent);
    const dark = outlined(new THREE.MeshStandardMaterial({ color: 0x2A2732, map: skins().stone.map, normalMap: skins().stone.normalMap, roughness: 0.6, metalness: 0.25, flatShading: true }), 0x8FA0D8, 0.45);
    const light = new THREE.MeshBasicMaterial({ color: def.glow }), core = new THREE.MeshBasicMaterial({ color: 0xFF8A20 });
    let seed = 1;
    const rock = (sx, sy, sz, material, x = 0, y = 0, z = 0, o = {}) => mesh(chunk(sx, sy, sz, { seed: seed++, ...o }), material, x, y, z);
    // the furnace inside, seen between the plates, and at every joint
    const ember = (parent, sx, sy, sz, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(chunk(sx, sy, sz, { square: 1, rough: 0.25, seed: seed++ }), core); o.position.set(x, y, z); parent.add(o); return o; };
    const signs = [];
    const sign = (parent, which, size, x, y, z, rx = 0, ry = 0) => {
        const o = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: skins().runes[which], transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
        o.position.set(x, y, z); o.rotation.set(rx, ry, 0); parent.add(o); signs.push(o);
    };

    const root = new THREE.Group(), hips = group(0, 1.0, 0), chest = group(0, 0.34, 0.04), head = group(0, 0.7, 0.36);
    root.add(hips); hips.add(chest); chest.add(head);
    ember(hips, 0.24, 0.26, 0.22, 0, 0.12, 0);
    hips.add(rock(0.36, 0.2, 0.3, stone, 0, -0.02, 0.02), rock(0.14, 0.2, 0.08, dark, 0, -0.12, 0.3));
    // a barrel chest built of slabs round the furnace
    ember(chest, 0.38, 0.34, 0.26, 0, 0.14, 0);
    for (const s of [-1, 1]) {
        chest.add(rock(0.36, 0.27, 0.18, stone, s * 0.34, 0.33, 0.25), rock(0.22, 0.13, 0.13, stone, s * 0.19, -0.02, 0.27), rock(0.17, 0.11, 0.11, dark, s * 0.16, -0.22, 0.22));
        chest.add(rock(0.33, 0.36, 0.22, stone, s * 0.37, 0.24, -0.2), rock(0.2, 0.24, 0.16, dark, s * 0.5, -0.02, 0.02));
    }
    chest.add(rock(0.3, 0.2, 0.28, dark, 0, 0.6, -0.14), rock(0.14, 0.4, 0.12, dark, 0, 0.12, -0.38));
    for (let i = 0; i < 4; i++) { const spike = mesh(new THREE.ConeGeometry(0.085, 0.34 - i * 0.04, 5), dark, 0, 0.66 - i * 0.2, -0.45 - (i ? 0.02 : 0)); spike.rotation.x = -1.15 - i * 0.12; chest.add(spike); }
    sign(chest, 0, 0.34, 0.35, 0.34, 0.45); sign(chest, 1, 0.26, -0.37, 0.33, 0.45);
    // a low head between the shoulders: heavy brow, short snout, horns swept back, tusks
    head.add(rock(0.27, 0.24, 0.26, stone), rock(0.3, 0.085, 0.13, dark, 0, 0.11, 0.19), rock(0.17, 0.11, 0.17, stone, 0, -0.08, 0.23), rock(0.2, 0.07, 0.15, dark, 0, -0.19, 0.18));
    const eyes = [-1, 1].map(s => {
        const e = mesh(new THREE.SphereGeometry(0.042, 10, 8), light, s * 0.11, 0.025, 0.25); e.scale.set(1.5, 0.65, 0.7); head.add(e);
        const halo = puff(def.glow, 0.28, 0.75); halo.position.set(0, 0, 0.04); e.add(halo);
        return e;
    });
    const tooth = mat(0xD8D2C4, 0.5);
    for (const s of [-1, 1]) {
        const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(s * 0.17, 0.15, 0), new THREE.Vector3(s * 0.55, 0.45, -0.02), new THREE.Vector3(s * 0.42, 0.68, -0.42));
        for (let i = 0; i < 7; i++) { const c = mesh(new THREE.ConeGeometry(0.09 - i * 0.011, 0.19, 6), dark); curve.getPointAt(i / 7, c.position); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), curve.getTangentAt(i / 7)); head.add(c); }
        const tusk = mesh(new THREE.ConeGeometry(0.028, 0.14, 6), tooth, s * 0.11, -0.13, 0.35); tusk.rotation.x = -0.2; head.add(tusk);
    }
    // arms: boulder shoulders, forearms like tree trunks, fists that reach the ground
    const arms = [-1, 1].map(s => {
        const shoulder = group(s * 0.74, 0.38, 0.0), elbow = group(s * 0.13, -0.5, 0);
        ember(shoulder, 0.17, 0.17, 0.17);
        shoulder.add(rock(0.33, 0.27, 0.32, stone, s * 0.07, 0.11, 0), rock(0.2, 0.12, 0.22, dark, s * 0.2, 0.33, -0.02), rock(0.17, 0.23, 0.18, stone, s * 0.08, -0.27, 0), elbow);
        ember(elbow, 0.12, 0.2, 0.12, 0, -0.08, 0);
        elbow.add(rock(0.24, 0.3, 0.25, stone, s * 0.02, -0.27, 0.05), rock(0.12, 0.22, 0.13, dark, s * 0.2, -0.22, 0.02), rock(0.21, 0.07, 0.23, dark, 0, -0.52, 0.07), rock(0.23, 0.17, 0.25, stone, 0, -0.66, 0.11));
        for (const f of [-1, 0, 1]) elbow.add(rock(0.065, 0.11, 0.075, stone, f * 0.13, -0.79, 0.25), rock(0.05, 0.08, 0.06, dark, f * 0.135, -0.88, 0.2));
        elbow.add(rock(0.075, 0.12, 0.075, stone, -s * 0.24, -0.68, 0.16));
        sign(shoulder, 2, 0.3, s * 0.1, 0.13, 0.34); sign(elbow, s > 0 ? 0 : 1, 0.24, s * 0.02, -0.27, 0.31);
        moss(shoulder, s * 0.1, 0.38, -0.06, 0.24, 34, 5 + s);
        chest.add(shoulder);
        return { shoulder, elbow, s };
    });
    const legs = [-1, 1].map(s => {
        const hip = group(s * 0.33, -0.08, 0), shin = group(s * 0.04, -0.42, 0.13);
        ember(hip, 0.12, 0.2, 0.12, 0, -0.12, 0);
        hip.add(rock(0.19, 0.24, 0.21, stone, s * 0.03, -0.2, 0.07), shin);
        ember(shin, 0.1, 0.1, 0.1);
        shin.add(rock(0.11, 0.09, 0.08, dark, 0, 0.01, 0.12), rock(0.16, 0.2, 0.18, stone, 0, -0.23, -0.03), rock(0.22, 0.1, 0.28, stone, 0, -0.47, 0.07));
        for (const f of [-1, 1]) shin.add(rock(0.08, 0.06, 0.1, dark, f * 0.11, -0.52, 0.34));
        hips.add(hip);
        return { hip, shin, s };
    });
    moss(chest, 0, 0.74, -0.2, 0.34, 40, 11); moss(head, 0, 0.24, -0.08, 0.16, 16, 13);
    // wings: three stone ribs with a scalloped membrane between them
    const skin = outlined(mat(0x3A3448, 0.7, { side: THREE.DoubleSide, map: skins().flesh.map, normalMap: skins().flesh.normalMap, emissive: 0x1A0C04 }), 0xFF9A40, 0.35);
    const wings = [-1, 1].map(s => {
        const shape = new THREE.Shape();
        shape.moveTo(0, 0); shape.lineTo(0.55, 0.85); shape.lineTo(1.65, 0.7); shape.quadraticCurveTo(1.2, 0.35, 1.45, -0.15);
        shape.quadraticCurveTo(0.95, 0, 0.95, -0.55); shape.quadraticCurveTo(0.6, -0.25, 0.3, -0.62); shape.lineTo(0, -0.25);
        const wing = group(s * 0.3, 0.46, -0.42), sheet = mesh(new THREE.ShapeGeometry(shape, 10), skin);
        const bone = (ax, ay, bx, by, w) => { const len = Math.hypot(bx - ax, by - ay), b = mesh(new THREE.CylinderGeometry(w * 0.45, w, len, 5), dark, (ax + bx) / 2, (ay + by) / 2, 0); b.rotation.z = Math.atan2(ay - by, ax - bx) + PI / 2; return b; };
        const hook = mesh(new THREE.ConeGeometry(0.05, 0.22, 5), dark, 0.56, 0.98, 0);
        const flip = group(0, 0, 0, sheet, hook, bone(0, 0, 0.55, 0.85, 0.11), bone(0.55, 0.85, 1.65, 0.7, 0.075), bone(0.55, 0.85, 1.45, -0.15, 0.05), bone(0.55, 0.85, 0.95, -0.55, 0.05));
        flip.scale.x = s;
        wing.add(flip); chest.add(wing);
        return { wing, s };
    });
    const tail = [];
    let joint = hips;
    for (let i = 0; i < 6; i++) { const next = group(0, i ? -0.02 : -0.12, i ? -0.23 : -0.28); next.add(rock(0.13 - i * 0.016, 0.11 - i * 0.013, 0.15, i % 2 ? dark : stone)); joint.add(next); tail.push(next); joint = next; }
    // dust and heat lifting off its back
    const wisps = Array.from({ length: 7 }, (_, i) => { const s = puff(0xFF9A40, 0.1, 0.8); root.add(s); return { s, t: i / 7, x: (i % 2 ? 1 : -1) * (0.3 + (i % 3) * 0.2) }; });

    const pose = easing({ lift: 0, lean: 0.3, twist: 0, headX: -0.1, armX: -0.25, armZ: 0.12, elbow: -0.35, legX: 0, shin: 0, wing: 0.35, flap: 0, spread: 0 });
    let gait = 0;
    const joints = [];
    root.traverse(o => { if (!o.isMesh) joints.push(o); });
    for (const o of joints) weld(o);
    function animate(view, dt, time, rate) {
        const speed = Math.hypot(view.vel.x, view.vel.z), moving = view.grounded && speed > 0.6 && view.state === 'free', p = phase(view), m = p.move;
        gait += dt * (moving ? 2 + speed * 1.1 : 0);
        const breath = Math.sin(time * 1.4);
        const want = { lift: breath * 0.015, lean: 0.3 + breath * 0.02, twist: 0, headX: -0.15, armX: -0.3 + breath * 0.04, armZ: 0.12, elbow: -0.35, legX: 0, shin: 0, wing: 0.3 + breath * 0.04, flap: 0, spread: 0 };
        let turns = [0, 0], glowing = 0.8 + breath * 0.25;
        if (moving) { want.lift = Math.abs(Math.sin(gait)) * 0.12; want.lean = 0.42; }
        if (!view.grounded) { want.wing = 1; want.flap = Math.sin(time * 11) * 0.5; want.legX = -0.5; want.shin = 0.8; want.armX = -0.7; want.lean = 0.45; }
        if (m) {
            glowing = 1.2 + p.u;
            if (m.kind === 'melee' || m.kind === 'grab') {
                const big = view.moveKey === 'heavy' || view.moveKey === 'smash' || view.moveKey === 'slam' || view.moveKey === 'launcher' || view.chain === 2;
                if (m.kind === 'grab') Object.assign(want, { armX: -1.55, armZ: p.striking ? -0.15 : 0.6, elbow: -0.2, lean: 0.45 });
                else if (view.moveKey === 'launcher') Object.assign(want, { armX: p.winding ? 0.5 : -2.5, elbow: -0.3, lean: p.winding ? 0.7 : -0.15, lift: p.winding ? -0.2 : 0.15 });
                else if (big) Object.assign(want, { armX: p.winding ? -2.8 : -0.9, armZ: 0.2, elbow: p.winding ? -0.6 : -0.1, lean: p.winding ? -0.05 : 0.75, wing: p.winding ? 0.85 : 0.5, lift: p.winding ? 0.1 : -0.1 });
                else { const side = view.chain === 1 ? 0 : 1, a = p.winding ? 0.55 : -1.75; turns = side ? [0, a + 0.3] : [a + 0.3, 0]; want.twist = (side ? 1 : -1) * (p.winding ? 0.35 : -0.4); want.lean = 0.42; }
            } else if (m.kind === 'shot') Object.assign(want, { wing: 1, flap: p.winding ? -0.7 : 0.8, lean: p.winding ? -0.1 : 0.6, armX: p.winding ? 0.3 : -0.9 });  // Wing Gust
            else if (m.kind === 'leap') Object.assign(want, view.grounded && p.winding ? { lift: -0.3, lean: 0.75, legX: -0.8, shin: 1.2, wing: 1, flap: -0.6, armX: 0.3 } : { wing: 1, flap: Math.sin(time * 14) * 0.6, armX: -2.6, lean: view.grounded ? 0.8 : 0.3, legX: -0.7, shin: 1 });
            else if (m.kind === 'bloom') Object.assign(want, { lift: -0.28, lean: 0.55, headX: 0.35, armX: -1.2, armZ: -0.45, elbow: -1.6, wing: 0.05, legX: -0.6, shin: 0.9 });  // curls up like a waterspout
            else if (p.winding) Object.assign(want, { lift: -0.3, lean: 0.75, armX: 0.5, elbow: -0.9, wing: 0.1, legX: -0.6, shin: 0.9 });  // the ultimate: gathers
            else Object.assign(want, { lift: 0.35, lean: -0.25, headX: -0.5, armX: -2.7, armZ: 0.55, wing: 1, flap: 0.3, spread: 0.3 });
        }
        if (view.react) { const t = view.react.t; Object.assign(want, t < 0.55 ? { headX: -0.4 + Math.sin(t * 24) * 0.25, armZ: 0.3, lean: 0.1, wing: 0.2 } : { wing: 1, flap: Math.sin(t * 20) * 0.35, lean: 0, headX: -0.35, lift: 0.08 }); }
        if (view.surge !== undefined) Object.assign(want, view.surge < 0.45 ? { lift: -0.3, lean: 0.7, armX: 0.4, wing: 0.1 } : { lift: 0.5, lean: -0.2, armX: -2.6, armZ: 0.55, wing: 1, flap: 0.4, headX: -0.45 });
        if (view.pose) Object.assign(want, { wing: 1, flap: breath * 0.08, lean: 0.12, armX: -0.65, armZ: 0.55, elbow: -1.1, headX: -0.2 });
        if (view.state === 'block') Object.assign(want, { lift: -0.15, armX: -1.5, armZ: -0.35, elbow: -1.3, headX: 0.25, wing: 0.1 });
        if (view.state === 'dodge') Object.assign(want, { lift: 0.1, lean: 0.8, wing: 0.9, flap: -0.5 });
        if (view.state === 'stun') Object.assign(want, { lean: -0.2, headX: -0.3 + Math.sin(time * 5) * 0.2, twist: Math.sin(time * 4) * 0.2, armX: 0.2, armZ: 0.5, wing: 0.55, flap: -0.3 });
        if (view.state === 'ko') { Object.assign(want, { lift: -0.45, lean: 0.8, headX: 0.6, armX: -0.4, armZ: 0.7, legX: -1.1, shin: 1.5, wing: 0.6, flap: -0.6 }); glowing = 0.25; }
        if (view.won) Object.assign(want, { wing: 1, flap: Math.sin(time * 5) * 0.35, headX: -0.5, armX: -2.4 + Math.sin(time * 5) * 0.2, armZ: 0.6, lean: -0.1, lift: Math.abs(Math.sin(time * 2.5)) * 0.12 });

        const n = pose(want, 1 - Math.pow(m ? 1e-8 : 0.0006, dt));
        hips.position.y = 0.95 + n.lift;
        chest.rotation.set(n.lean, n.twist, 0);
        head.rotation.set(n.headX - n.lean * 0.6, -n.twist * 0.6, view.state === 'stun' ? Math.sin(time * 6) * 0.2 : 0);
        const stride = moving ? Math.sin(gait) : 0;
        arms.forEach((a, i) => { a.shoulder.rotation.set((turns[i] || n.armX) - n.lean * 0.4 + stride * a.s * 0.45, 0, a.s * (n.armZ + n.spread)); a.elbow.rotation.x = n.elbow; });
        legs.forEach(l => { l.hip.rotation.x = n.legX - stride * l.s * 0.6; l.shin.rotation.x = n.shin + Math.max(0, stride * l.s) * 0.5; });
        wings.forEach(w => { w.wing.rotation.set(0, w.s * (1.25 - n.wing * 1.05), w.s * (n.flap * 0.7 - (1 - n.wing) * 0.5)); w.wing.scale.setScalar(0.62 + n.wing * 0.5); });
        tail.forEach((t, i) => { t.rotation.y = Math.sin(time * 1.6 - i * 0.7) * 0.16 - rate * 0.03; t.rotation.x = i ? 0.05 : -0.3; });
        const stoned = view.shield > 0 || (m && m.kind === 'bloom') ? 1 : 0;
        hard.value += (stoned - hard.value) * Math.min(1, dt * 8);
        glow.value = view.hurtFlash > 0 ? 3 : glowing;
        eyes.forEach(e => { e.visible = view.state !== 'ko' && hard.value < 0.6; });
        const alive = (view.state === 'ko' ? 0.25 : 1) * (1 - hard.value);
        core.color.setHex(view.hurtFlash > 0 ? 0xFFF0C0 : 0x8D8AA0).lerp(new THREE.Color(0xFF8A20), view.hurtFlash > 0 ? 0 : alive * clamp01(0.55 + glowing * 0.35));
        signs.forEach((o, i) => { o.material.opacity = alive * clamp01(0.45 + glowing * 0.3 + Math.sin(time * 2 + i) * 0.15); });
        wisps.forEach(w => {
            const u = (w.t + time * 0.35) % 1;
            w.s.position.set(w.x + Math.sin(time * 2 + w.t * 9) * 0.1, 1.7 + n.lift + u * 1.3, -0.25);
            w.s.material.opacity = Math.sin(u * PI) * 0.7 * alive;
        });
    }
    return { root, animate };
}

// --- the dragon: the Dragon Realms rig, in the colours of an elder, driven by the fight ---------------------------
const ELDER = {
    colors: { back: 0x3A0E10, side: 0x8E2216, belly: 0xE8B255, membrane: 0xC8441A, horn: 0xF0DFB4, spine: 0x241418, claw: 0x2A1A18, tooth: 0xF1E6C8, eye: 0xFFC21A },
    body: { wing: 1.0, bulk: 1.15 },
};
const DRAGON_SIZE = 0.66;

function dragon(def) {
    const rig = buildDragon(ELDER), root = new THREE.Group(), pivot = new THREE.Group();
    pivot.add(rig.root); root.add(pivot); rig.root.scale.setScalar(DRAGON_SIZE);
    hideRim.value.setHex(0xFF9238);  // lit from below by its own fire
    // an elder's crown: two great ridged horns and a row of smaller ones along the jaw
    const horn = new THREE.MeshStandardMaterial({ color: 0x2E1C18, map: skins().stone.map, normalMap: skins().stone.normalMap, roughness: 0.4, metalness: 0.25 });
    const gold = new THREE.MeshStandardMaterial({ color: 0xF0C060, roughness: 0.3, metalness: 0.7, emissive: 0x4A2A08 });
    const crown = new THREE.Group();
    rig.head.add(crown);
    for (const s of [-1, 1]) {
        const curve = new THREE.CubicBezierCurve3(new THREE.Vector3(s * 0.16, 0.2, -0.05), new THREE.Vector3(s * 0.42, 0.52, -0.25), new THREE.Vector3(s * 0.55, 0.62, -0.75), new THREE.Vector3(s * 0.42, 0.5, -1.1));
        for (let i = 0; i < 11; i++) {
            const c = mesh(new THREE.ConeGeometry(0.095 - i * 0.0075, 0.2, 7), i % 3 === 2 ? gold : horn);
            curve.getPointAt(i / 11, c.position); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), curve.getTangentAt(i / 11)); crown.add(c);
        }
        for (let i = 0; i < 3; i++) { const c = mesh(new THREE.ConeGeometry(0.045 - i * 0.006, 0.28 - i * 0.04, 6), gold, s * (0.27 - i * 0.02), -0.06 - i * 0.02, -0.12 - i * 0.14); c.rotation.set(-1.9, 0, -s * 0.5); crown.add(c); }
    }
    weld(crown);
    // the fire it holds: a glow at the mouth that swells before it breathes, and sparks drifting up
    const maw = puff(0xFF8A20, 0.5, 0), heart = puff(0xFF6A10, 1.2, 0.3), spot = new THREE.Vector3();
    const sparks = Array.from({ length: 8 }, (_, i) => { const s = puff(0xFFB040, 0.09, 0); root.add(s); return { s, t: i / 8, a: i * 2.4 }; });
    root.add(maw, heart);
    const pose = easing({ lift: 0, z: 0, pitch: 0, spin: 0, roll: 0 });
    let act = '', since = 0, swung = 0;
    function animate(view, dt, time, rate) {
        const speed = Math.hypot(view.vel.x, view.vel.z), p = phase(view), m = p.move;
        let next = null, mood = 'calm', fly = !view.grounded && view.state !== 'ko' ? { flap: true } : null, t = null;
        const want = { lift: 0, z: 0, pitch: 0, spin: 0, roll: 0 };
        if (m) {
            if (m.kind === 'melee' && view.moveKey === 'heavy') { want.spin = p.winding ? 0.7 * p.u : -TAU * Math.min(1, p.s * 1.4); next = 'swish'; mood = 'excited'; }  // the tail comes round
            else if (m.kind === 'melee' || m.kind === 'grab') { next = 'fetch'; mood = 'excited'; want.z = p.winding ? -0.3 * p.u : p.striking ? 0.6 : 0.2; want.pitch = view.moveKey === 'launcher' ? (p.winding ? 0.25 : -0.45) : p.winding ? -0.14 : 0.2; }
            else if (m.kind === 'shot') { next = p.winding ? 'look' : 'breathe'; want.z = p.winding ? -0.2 : 0.25; want.pitch = p.winding ? -0.12 : 0.05; }
            else if (m.kind === 'spin') { next = 'breathe'; want.pitch = p.winding ? -0.2 * p.u : 0.04; }  // Long Breath
            else if (m.kind === 'leap') { next = p.winding ? 'sniff' : null; fly = view.grounded ? null : { flap: true }; want.pitch = view.grounded ? 0 : 0.2; }
            else if (m.kind === 'line') {  // Skyfire: rears, climbs out of reach of the eye, then breathes down
                const up = p.winding ? clamp01((p.u - 0.3) / 0.5) : 1;
                if (up > 0) { fly = { flap: true }; next = p.striking ? 'breathe' : null; } else next = 'greet';
                const down = !p.winding && !p.striking ? clamp01((view.t - m.windup - m.active) / m.recover) : 0;
                want.lift = up * (1 - down) * 3.4; want.pitch = up * (p.striking ? 0.35 : 0.1) * (1 - down);
            } else next = 'greet';
        }
        if (view.react) { next = 'greet'; t = view.react.t * 1.6; }
        if (view.surge !== undefined) { fly = view.surge > 0.45 ? { flap: true } : null; next = view.surge > 0.45 ? 'breathe' : 'sniff'; want.lift = view.surge > 0.45 ? Math.sin((view.surge - 0.45) / 0.55 * PI) * 1 : 0; }
        if (view.pose) { next = 'gust'; }
        if (view.state === 'block') next = 'guard';
        if (view.state === 'dodge') { want.roll = view.t / 24 * TAU; fly = { flap: true }; }
        if (view.state === 'stun') { next = 'startle'; mood = 'startled'; want.roll = Math.sin(time * 5) * 0.1; }
        if (view.state === 'ko') { next = 'sleep'; mood = 'sleepy'; want.roll = 0.18; }
        if (view.won) next = 'celebrate';
        if (next !== act) { act = next; since = 0; }
        since += dt;
        const n = pose(want, 1 - Math.pow(1e-6, dt));
        // a full turn or roll finishes rather than unwinding
        if (!want.spin) n.spin = 0;
        if (!want.roll) n.roll = 0;
        pivot.position.set(0, n.lift, n.z);
        pivot.rotation.set(n.pitch, n.spin, n.roll);
        rig.animate({ act, t: t === null ? since : t, mood, speed: view.state === 'free' ? speed : 0, turn: rate * 0.4, look: null, calm: false, fly }, dt, time);
        root.updateMatrixWorld(true);
        rig.mouth.getWorldPosition(spot); root.worldToLocal(spot);
        const asleep = view.state === 'ko', hot = act === 'breathe' ? 1 : m && (m.kind === 'shot' || m.kind === 'spin' || m.kind === 'line') ? p.u : 0;
        maw.position.copy(spot); maw.scale.setScalar(0.35 + hot * 1.1 + Math.sin(time * 17) * 0.05 * hot); maw.material.opacity = asleep ? 0 : 0.18 + hot * 0.75;
        heart.position.set(0, 0.95 + n.lift, 0.55 + n.z); heart.material.opacity = asleep ? 0.04 : 0.16 + Math.sin(time * 2.2) * 0.07 + hot * 0.3;
        sparks.forEach(k => {
            const u = (k.t + time * 0.4) % 1;
            k.s.position.set(Math.cos(k.a + time * 0.6) * (0.5 + u * 0.4), 0.3 + n.lift + u * 2.1, Math.sin(k.a * 1.7 + time * 0.4) * 0.8);
            k.s.material.opacity = asleep ? 0 : Math.sin(u * PI) * 0.85;
        });
    }
    return { root, animate };
}

// --- the abyss beast: a crowned horror of the deep, standing on its arms --------------------------------------
const UP = new THREE.Vector3(0, 1, 0), FORWARD = new THREE.Vector3(0, 0, 1);

// Dark wet skin with veins of cold light that pulse along it
function deepSkin(color, glow, light) {
    const tex = skins().flesh, beat = { value: 0 }, bright = { value: 1 };
    const m = new THREE.MeshStandardMaterial({ color, map: tex.map, normalMap: tex.normalMap, roughness: 0.28, metalness: 0.3 });
    outlined(m, 0x8A5CFF, 0.95, shader => {
        Object.assign(shader.uniforms, { uBeat: beat, uBright: bright, uVein: { value: new THREE.Color(glow) } });
        shader.vertexShader = 'varying vec3 vObj;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vObj = position;');
        shader.fragmentShader = 'varying vec3 vObj; uniform float uBeat; uniform float uBright; uniform vec3 uVein;\n' + shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
 {
  vec3 q = vObj * 4.0 + 0.55 * sin(vObj.yzx * 7.0);
  float vein = 1.0 - smoothstep(0.0, 0.16, abs(sin(q.x * 1.3 + sin(q.y)) + sin(q.y * 1.7 + sin(q.z)) + sin(q.z * 1.1 + sin(q.x))));
  float where = smoothstep(0.0, 0.8, sin(vObj.x * 3.1 + 2.0) * sin(vObj.z * 2.7) + sin(vObj.y * 2.2));
  float run = 0.55 + 0.45 * sin(vObj.y * 5.0 - uBeat * 2.6);
  float dots = step(0.985, fract(sin(dot(floor(vObj * 26.0), vec3(12.9898, 78.233, 37.719))) * 43758.5453));
  totalEmissiveRadiance += uVein * (vein * where * run * 0.9 + dots * (0.6 + 0.4 * sin(uBeat * 3.0 + vObj.x * 20.0))) * uBright;
 }`);
    });
    return { m, beat, bright };
}

// A slit-pupilled iris, painted once per colour
const irises = {};
function irisMap(inner, outer) {
    return irises[inner] || (irises[inner] = painted(128, 128, x => {
        const g = x.createRadialGradient(64, 64, 4, 64, 64, 62);
        g.addColorStop(0, '#FFFFFF'); g.addColorStop(0.18, inner); g.addColorStop(0.72, outer); g.addColorStop(1, '#05030A');
        x.fillStyle = g; x.fillRect(0, 0, 128, 128);
        const r = random(9);
        x.strokeStyle = 'rgba(5,3,10,.45)'; x.lineWidth = 2;
        for (let i = 0; i < 60; i++) { const a = r() * TAU; x.beginPath(); x.moveTo(64 + Math.cos(a) * 14, 64 + Math.sin(a) * 14); x.lineTo(64 + Math.cos(a + (r() - 0.5) * 0.2) * (34 + r() * 24), 64 + Math.sin(a) * (34 + r() * 24)); x.stroke(); }
        x.fillStyle = '#030106'; x.beginPath(); x.ellipse(64, 64, 9, 42, 0, 0, TAU); x.fill();
        x.fillStyle = 'rgba(255,255,255,.95)'; x.beginPath(); x.ellipse(82, 42, 7, 10, 0.6, 0, TAU); x.fill();
    }));
}

// A curved spine of one piece, thinning to a point
function horned(curve, thick, along = 14, around = 8) {
    const g = new THREE.TubeGeometry(curve, along, thick, around), p = g.attributes.position, centre = new THREE.Vector3(), v = new THREE.Vector3();
    for (let i = 0; i <= along; i++) {
        curve.getPointAt(i / along, centre);
        const k = Math.pow(1 - i / along, 0.8) * (1 + (i % 2) * 0.12) + 0.02;
        for (let j = 0; j <= around; j++) { const n = i * (around + 1) + j; v.fromBufferAttribute(p, n).sub(centre).multiplyScalar(k).add(centre); p.setXYZ(n, v.x, v.y, v.z); }
    }
    return g;
}

// A tentacle: one unbroken tube, rebuilt along its spine every frame
const RINGS = 20, SIDES = 10;
function tube(material, under) {
    const count = (RINGS + 1) * SIDES, g = new THREE.BufferGeometry(), index = [];
    const position = new Float32Array(count * 3), normal = new Float32Array(count * 3), uv = new Float32Array(count * 2), color = new Float32Array(count * 3);
    for (let i = 0; i <= RINGS; i++) for (let j = 0; j < SIDES; j++) {
        const k = i * SIDES + j, below = clamp01(-Math.sin(j / SIDES * TAU) * 1.6), tip = clamp01((i / RINGS - 0.6) / 0.4);
        uv[k * 2] = j / SIDES * 2; uv[k * 2 + 1] = i / RINGS * 4;
        color.set([1 + below * under[0] + tip * 0.5, 1 + below * under[1] + tip * 2, 1 + below * under[2] + tip * 2], k * 3);
        if (i < RINGS) { const a = k, b = i * SIDES + (j + 1) % SIDES, c = a + SIDES, d = b + SIDES; index.push(a, b, c, b, d, c); }
    }
    g.setAttribute('position', new THREE.BufferAttribute(position, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('normal', new THREE.BufferAttribute(normal, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setAttribute('color', new THREE.BufferAttribute(color, 3));
    g.setIndex(index);
    const o = new THREE.Mesh(g, material);
    o.castShadow = true; o.frustumCulled = false;
    return o;
}

function abyss(def) {
    const { m: hide, beat, bright } = deepSkin(0x4A2C86, def.glow);
    const limb = deepSkin(0x452A7C, def.glow);
    limb.m.vertexColors = true;
    const shellMat = outlined(new THREE.MeshStandardMaterial({ color: 0x241838, map: skins().stone.map, normalMap: skins().stone.normalMap, roughness: 0.35, metalness: 0.45, flatShading: true }), 0x40E8D0, 0.5);
    const bone = outlined(mat(0x9C88B8, 0.35, { metalness: 0.15, map: skins().stone.map }), 0x6AFFE8, 0.4);
    const glowing = new THREE.MeshBasicMaterial({ color: def.glow });
    const cup = mat(0xB07AD8, 0.3, { emissive: def.glow, emissiveIntensity: 0.18 });
    const root = new THREE.Group(), bulk = group(0, 1.2, 0);
    root.add(bulk);
    // a hunched, lumpen mantle: heavier at the back, drawn up into a hood
    const shell = new THREE.SphereGeometry(1, 56, 40), p = shell.attributes.position;
    for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const lumps = (fbm(x * 2.4 + 9, y * 2.4 + z * 1.9 + 9) - 0.47) * 0.42, ridge = Math.pow(Math.max(0, 1 - Math.abs(x) * 3.2), 2) * Math.max(0, -z + y * 0.6) * 0.14;
        const k = 1 + lumps + ridge, hood = y > 0 && z < 0 ? -z * y * 0.55 : 0;
        p.setXYZ(i, x * k * (0.8 - Math.max(0, y) * 0.18), y * k * (y > 0 ? 0.98 : 0.66) + hood * 0.5, z * k * 0.72 - hood * 0.35);
    }
    shell.computeVertexNormals();
    bulk.add(mesh(shell, hide));
    const front = (x, y) => 0.74 * Math.sqrt(Math.max(0.05, 1 - (x / 0.78) ** 2 - (y / (y > 0 ? 0.98 : 0.66)) ** 2));
    // chitin plates down its back
    for (let i = 0; i < 6; i++) {
        const y = 0.78 - i * 0.22, plate = mesh(chunk(0.34 - Math.abs(i - 2) * 0.035, 0.11, 0.16, { seed: 40 + i, rough: 0.2 }), shellMat, 0, y, -front(0, y) - 0.12);
        plate.rotation.x = 0.7 - i * 0.22; bulk.add(plate);
    }
    // a crown of curving spines, lit at the tips
    const spines = [[0, 0.9, -0.15, 0.95], [0.3, 0.82, -0.2, 0.8], [-0.3, 0.82, -0.2, 0.8], [0.55, 0.55, -0.25, 0.62], [-0.55, 0.55, -0.25, 0.62], [0.2, 0.7, -0.55, 0.7], [-0.2, 0.7, -0.55, 0.7]].map(([x, y, z, long]) => {
        const base = group(x * 0.85, y, z);
        const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(), new THREE.Vector3(x * long * 0.9, long * 0.75, -long * 0.15), new THREE.Vector3(x * long * 0.75, long * 1.05, long * 0.3));
        base.add(mesh(horned(curve, 0.085), bone));
        const tip = puff(def.glow, 0.3, 0.6); curve.getPointAt(1, tip.position); base.add(tip);
        bulk.add(base);
        return base;
    });
    // one great eye under a heavy lid, and lesser ones scattered round it, each blinking on its own
    const orb = mat(0x1A0E2A, 0.08, { metalness: 0.3 });
    const eyes = [[0, 0.3, 0.24], [-0.43, 0.46, 0.1], [0.45, 0.44, 0.115], [-0.5, 0.14, 0.075], [0.53, 0.1, 0.07], [-0.2, 0.68, 0.075], [0.21, 0.72, 0.062], [-0.62, 0.34, 0.052], [0.64, 0.29, 0.056], [0.37, 0.65, 0.045]].map(([x, y, r], i) => {
        const big = !i, eye = group(x, y, front(x, y) * 0.94);
        eye.rotation.set(-y * 0.45, x * 0.95, 0);
        const map = big ? irisMap('#FFD25A', '#C0481A') : irisMap('#C8FFF0', '#12907A');
        const ball = mesh(new THREE.SphereGeometry(r, 24, 18), orb);
        const iris = mesh(new THREE.SphereGeometry(r * 1.01, 24, 18, 0, TAU, 0, 0.85), new THREE.MeshBasicMaterial({ map }));
        // lay the painted iris flat on the front of the ball
        { const q = iris.geometry.attributes.position, uv = iris.geometry.attributes.uv; iris.geometry.rotateX(PI / 2); const span = r * Math.sin(0.85) * 2.02; for (let k = 0; k < q.count; k++) uv.setXY(k, 0.5 + q.getX(k) / span, 0.5 + q.getY(k) / span); }
        const socket = mesh(new THREE.TorusGeometry(r * 1.12, r * 0.34, 10, 28), hide, 0, 0, r * 0.1);
        const lid = mesh(new THREE.SphereGeometry(r * 1.13, 20, 10, 0, TAU, 0, PI * 0.5), hide);
        const halo = puff(big ? 0xFFA030 : def.glow, r * 3.4, big ? 0.35 : 0.45); halo.position.z = r * 0.9;
        eye.add(iris, lid, halo); bulk.add(eye);
        eye.updateMatrix();
        for (const still of [ball, socket]) { still.applyMatrix4(eye.matrix); bulk.add(still); }
        return { iris, lid, halo, wait: 1 + i * 0.6, big };
    });
    // the maw: two rings of curved teeth round a dark throat with a light far down
    const mouth = group(0, -0.19, front(0, -0.19) * 0.98);
    mouth.rotation.x = 0.22;
    const throat = mesh(new THREE.CircleGeometry(1, 36), new THREE.MeshBasicMaterial({ color: 0x04010A })), deep = puff(0x30E0C0, 0.5, 0.5);
    throat.position.z = -0.01; deep.position.z = 0.03;
    const lip = mesh(new THREE.TorusGeometry(1, 0.16, 10, 36), hide);
    mouth.add(throat, lip, deep); bulk.add(mouth);
    const tooth = new THREE.ConeGeometry(0.03, 0.16, 7); tooth.translate(0, 0.08, 0);
    const ivory = mat(0xE4DCCB, 0.25, { metalness: 0.1 });
    const teeth = [0, 1].flatMap(row => Array.from({ length: row ? 12 : 18 }, (_, i) => ({ a: i / (row ? 12 : 18) * TAU + row * 0.2, row })));
    const fangs = new THREE.InstancedMesh(tooth, ivory, teeth.length), one = new THREE.Object3D();
    fangs.frustumCulled = false; mouth.add(fangs);
    // all the suckers of all the arms
    const suckers = new THREE.InstancedMesh(new THREE.TorusGeometry(1, 0.45, 6, 12), cup, 48);
    suckers.frustumCulled = false; bulk.add(suckers);
    // eight arms of one piece each, ending in a lit hook, with a line of suckers underneath
    const arm = (angle, reach, y, front_, thick) => {
        const skinned = tube(limb.m, [0.9, 0.5, 0.7]);
        const hook = mesh(new THREE.ConeGeometry(0.035, 0.22, 7), glowing), tipGlow = puff(def.glow, 0.22, 0.8);
        hook.add(tipGlow);
        bulk.add(skinned, hook);
        return { angle, reach, y, front: front_, thick, skinned, hook, spine: Array.from({ length: RINGS + 1 }, () => new THREE.Vector3()), yaw: angle, pitch: 0.5, bend: 0, side: 0 };
    };
    const arms = [arm(0.8, 1.95, -0.28, true, 0.2), arm(-0.8, 1.95, -0.28, true, 0.2), arm(1.75, 1.7, -0.35, false, 0.18), arm(-1.75, 1.7, -0.35, false, 0.18), arm(2.65, 1.6, -0.3, false, 0.16), arm(-2.65, 1.6, -0.3, false, 0.16), arm(1.3, 1.55, 0.24, true, 0.13), arm(-1.3, 1.55, 0.24, true, 0.13)];
    // smoke of the deep, coiling round its feet
    const shade = new THREE.SpriteMaterial({ map: skins().glow, color: 0x10061E, transparent: true, opacity: 0.7, depthWrite: false });
    const smoke = Array.from({ length: 9 }, (_, i) => { const s = new THREE.Sprite(shade); root.add(s); return { s, a: i / 9 * TAU, r: 0.7 + (i % 3) * 0.28 }; });

    const turn = new THREE.Quaternion(), step = new THREE.Vector3(), dir = new THREE.Vector3(), side = new THREE.Vector3(), over = new THREE.Vector3(), tangent = new THREE.Vector3(), euler = new THREE.Euler(0, 0, 0, 'YXZ');
    // Lays one arm along a curve that bends a little more at each step, then wraps the tube round it
    function shape(a, i, n, time, gait, rate, dt) {
        const strike = a.front ? n.reach : n.reach * 0.2, up = a.front ? n.raise : n.raise * 0.5, swing = i % 2 ? 1 : -1, hit = Math.max(0, strike);
        const yaw = a.angle * (1 - hit * 0.8) - rate * 0.03, pitch = 0.62 - up * 1.15 - hit * 0.55, stepLong = a.reach * (1 + hit * 0.18) / RINGS;
        a.spine[0].set(Math.sin(a.angle) * 0.48, a.y, Math.cos(a.angle) * 0.4);
        let bendX = pitch, bendY = yaw;
        for (let j = 1; j <= RINGS; j++) {
            const u = j / RINGS;
            // droop to the floor, then curl up at the tip
            bendX += ((0.035 - 0.19 * u * u * (up > 0.3 ? 2 : 1.25)) * (1 - hit) + Math.sin(gait * 1.6 - u * 6 + i * 2) * 0.055 * n.wave) * (10 / RINGS) * 1.6;
            bendY += Math.sin(time * 1.6 - u * 5 + i) * 0.045 * n.wave * swing;
            step.set(0, 0, stepLong).applyEuler(euler.set(bendX, bendY, 0));
            a.spine[j].copy(a.spine[j - 1]).add(step);
            // nothing goes through the floor
            const floor = -bulk.position.y + 0.04;
            if (a.spine[j].y < floor) a.spine[j].y = floor;
        }
        const pos = a.skinned.geometry.attributes.position, nor = a.skinned.geometry.attributes.normal;
        for (let j = 0; j <= RINGS; j++) {
            const u = j / RINGS, radius = a.thick * Math.pow(1 - u * 0.9, 1.15) * (1 + Math.sin(j * 2.4 - time * 3) * 0.05);
            tangent.subVectors(a.spine[Math.min(RINGS, j + 1)], a.spine[Math.max(0, j - 1)]).normalize();
            side.crossVectors(tangent, UP).normalize(); if (!side.lengthSq()) side.set(1, 0, 0);
            over.crossVectors(side, tangent);
            for (let k = 0; k < SIDES; k++) {
                const t = k / SIDES * TAU, v = j * SIDES + k;
                dir.copy(side).multiplyScalar(Math.cos(t)).addScaledVector(over, Math.sin(t));
                pos.setXYZ(v, a.spine[j].x + dir.x * radius, a.spine[j].y + dir.y * radius, a.spine[j].z + dir.z * radius);
                nor.setXYZ(v, dir.x, dir.y, dir.z);
            }
            if (j % 3 === 2 && j < 18) {
                one.position.copy(a.spine[j]).addScaledVector(over, -radius * 0.94);
                one.quaternion.setFromUnitVectors(FORWARD, over);
                one.scale.setScalar(radius * 0.27);
                one.updateMatrix();
                suckers.setMatrixAt(i * 6 + (j - 2) / 3, one.matrix);
            }
        }
        pos.needsUpdate = true; nor.needsUpdate = true;
        a.hook.position.copy(a.spine[RINGS]);
        a.hook.quaternion.setFromUnitVectors(UP, tangent);
    }

    const pose = easing({ lift: 0, lean: 0, jaw: 0.1, reach: 0, raise: 0, wave: 1, squat: 0, open: 1 });
    let gait = 0;
    weld(bulk, new Set(arms.map(a => a.skinned)));  // the arms are rebuilt every frame
    weld(mouth, new Set([lip, throat]));
    function animate(view, dt, time, rate) {
        const speed = Math.hypot(view.vel.x, view.vel.z), moving = speed > 0.6 && view.state === 'free', ph = phase(view), m = ph.move;
        gait += dt * (moving ? 3 + speed : 1.3);
        const breath = Math.sin(time * 1.3);
        const want = { lift: breath * 0.04, lean: moving ? 0.16 : 0, jaw: 0.18 + breath * 0.05, reach: 0, raise: 0, wave: moving ? 1.7 : 1, squat: 0, open: 1 };
        if (m) {
            if (m.kind === 'melee' || m.kind === 'grab') Object.assign(want, { reach: ph.winding ? -0.5 : 1, raise: ph.winding ? 1 : view.moveKey === 'launcher' ? 1.3 : 0.25, lean: ph.winding ? -0.2 : 0.32, jaw: 0.5 });
            else if (m.kind === 'shot') Object.assign(want, { jaw: ph.winding ? 0.3 + ph.u * 0.7 : 1, lean: ph.winding ? -0.25 : 0.2, raise: 0.6 });
            else if (m.kind === 'trap') Object.assign(want, { reach: 0.3, raise: -0.9, squat: 0.35, jaw: 0.35, wave: 3 });  // the arms go into the floor
            else if (m.kind === 'burrow' && view.under) Object.assign(want, { lift: -3.4, wave: 3 });
            else if (m.kind === 'burrow') Object.assign(want, ph.winding ? { lift: -2.4 * ph.u, wave: 4, squat: 0.3 } : { lift: 0.35, raise: 1.2, jaw: 0.95 });
            else if (ph.winding) Object.assign(want, { squat: 0.4, raise: 1.4 * ph.u, jaw: ph.u, wave: 4, lift: -0.15 });  // The Maw
            else Object.assign(want, { lift: 0.3, raise: -0.6, reach: 0.8, jaw: 1, open: 1.2 });
        }
        if (view.react) { const t = view.react.t; Object.assign(want, { wave: 3.5, open: t < 0.4 ? 0.15 : 1.15, raise: t > 0.5 ? 0.9 : 0, jaw: t > 0.5 ? 0.9 : 0.1, lift: Math.sin(t * PI) * 0.15 }); }
        if (view.surge !== undefined) Object.assign(want, view.surge < 0.45 ? { squat: 0.45, raise: 0.3, open: 0.3 } : { lift: 0.55, raise: 1.5, jaw: 1, wave: 3, open: 1.25 });
        if (view.pose) Object.assign(want, { raise: 0.95, jaw: 0.6, lean: -0.08, open: 1.1, wave: 1.4 });
        if (view.state === 'block') Object.assign(want, { squat: 0.3, reach: 0.4, raise: 0.9, open: 0.3, jaw: 0 });
        if (view.state === 'stun') Object.assign(want, { lean: -0.3 + Math.sin(time * 5) * 0.1, open: 0.45, jaw: 0.6, raise: -0.2, wave: 0.4 });
        if (view.state === 'ko') Object.assign(want, { lift: -0.5, squat: 0.5, open: 0, jaw: 0.3, raise: -0.3, wave: 0.15 });
        if (view.won) Object.assign(want, { lift: 0.2 + Math.sin(time * 3) * 0.12, raise: 1.2, jaw: 0.85, wave: 2.5, open: 1.2 });

        const n = pose(want, 1 - Math.pow(m ? 1e-7 : 0.001, dt));
        bulk.position.y = 1.2 + n.lift - n.squat * 0.4;
        bulk.scale.set(1 + n.squat * 0.25, 1 - n.squat * 0.25 + breath * 0.02, 1 + n.squat * 0.2);
        bulk.rotation.set(n.lean, 0, view.state === 'dodge' ? Math.sin(view.t / 24 * PI) * 0.6 : Math.sin(gait * 0.5) * (moving ? 0.07 : 0.02));
        arms.forEach((a, i) => shape(a, i, n, time, gait, rate, dt));
        suckers.instanceMatrix.needsUpdate = true;
        spines.forEach((sp, i) => { sp.rotation.set(Math.sin(time * 1.1 + i) * 0.05 - n.raise * 0.12, 0, Math.sin(time * 0.9 + i * 2) * 0.05); });
        const wide = 0.2 + n.jaw * 0.05, tall = 0.07 + n.jaw * 0.17;
        throat.scale.set(wide, tall, 1); lip.scale.set(wide, tall, 0.35);
        deep.scale.setScalar(tall * 3.2); deep.material.opacity = 0.2 + n.jaw * 0.65;
        teeth.forEach(({ a, row }, i) => {
            const k = row ? 0.62 : 0.96, c = Math.cos(a), s = Math.sin(a);
            one.position.set(c * wide * k, s * tall * k, row ? 0.004 : 0.03);
            one.rotation.set(0.5 + row * 0.2, 0, a + PI / 2);
            one.scale.setScalar(Math.min(1, (row ? 0.45 : 0.55) + tall * 2.4) * (0.75 + 0.35 * Math.abs(s)));
            one.updateMatrix();
            fangs.setMatrixAt(i, one.matrix);
        });
        fangs.instanceMatrix.needsUpdate = true;
        const alive = view.state === 'ko' ? 0.2 : 1;
        eyes.forEach((e, i) => {
            e.wait -= dt;
            if (e.wait < -0.14) e.wait = 1.5 + Math.random() * 4;
            const shut = e.wait < 0 && view.state === 'free', open = shut ? 0 : clamp01(n.open);
            e.lid.rotation.x = -0.75 + (1 - open) * 2.2;
            e.halo.material.opacity = open * (e.big ? 0.32 : 0.4);
            e.iris.rotation.set(Math.sin(time * 0.7 + i) * 0.08, Math.sin(time * 0.9 + i * 2.1) * (e.big ? 0.22 : 0.1), 0);
        });
        beat.value = limb.beat.value = time;
        bright.value = limb.bright.value = view.hurtFlash > 0 ? 3 : alive * (m ? 1.6 : 1);
        smoke.forEach((w, i) => {
            const a = w.a + time * 0.35;
            w.s.position.set(Math.cos(a) * w.r, 0.18 + Math.sin(time * 1.4 + i) * 0.08, Math.sin(a) * w.r);
            w.s.scale.setScalar(0.75 + Math.sin(time + i * 2) * 0.2);
            w.s.visible = !view.under;
        });
    }
    return { root, animate };
}
