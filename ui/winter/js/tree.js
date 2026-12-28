// Pines made of alpha-cut branch cards, and the great tree with its lights, ribbon and forty places for ornaments.
import { PINES, TREE, heightAt } from './world.js';
import { SLOTS } from './save.js';
import { patch, lin, U } from './materials.js';
import { Bag, box } from './bag.js';
import { bulbStrings, seeded } from './village.js';
const THREE = window.THREE, PI = Math.PI;

// One sheet, two branches: green needles above, the same branch under snow below. Needles are single strokes
function branchSheet() {
    const N = 1024, H = 512, c = document.createElement('canvas'); c.width = N; c.height = H * 2; const x = c.getContext('2d'), rnd = seeded(9); x.lineCap = 'round';
    for (const snowy of [0, 1]) {
        const mid = H * (snowy + 0.5), twigs = [[0, mid, N - 60, mid, 9]];
        for (let i = 0; i < 26; i++) { const u = 0.03 + i / 26 * 0.93, s = i % 2 ? 1 : -1, l = (1 - u * 0.72) * 250 * (0.82 + rnd() * 0.3); twigs.push([u * (N - 60), mid, u * (N - 60) + l * 0.84, mid + s * Math.min(l * 0.82, H * 0.45), 4.5]); }
        for (const [x0, y0, x1, y1, w] of twigs) {
            x.strokeStyle = '#4a3324'; x.lineWidth = w; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke();
            const len = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0);
            for (let d = 6; d < len + 6; d += 3.1) for (const s of [-1, 1]) { const q = Math.min(1, d / len), px = x0 + (x1 - x0) * q, py = y0 + (y1 - y0) * q, an = a + s * (0.62 + rnd() * 0.35), l = 25 + rnd() * 14; if (Math.abs(py + Math.sin(an) * l - mid) > H * 0.49) continue; const g = 60 + rnd() * 62; x.strokeStyle = `rgb(${g * 0.40 | 0},${g | 0},${g * (0.62 + rnd() * 0.16) | 0})`; x.lineWidth = 2.6; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(an) * l, py + Math.sin(an) * l); x.stroke(); }
        }
        if (snowy) for (const [x0, y0, x1, y1, w] of twigs) { const n = Math.max(3, Math.hypot(x1 - x0, y1 - y0) / 15 | 0); for (let i = 0; i < n; i++) { const q = (i + 0.4 + rnd() * 0.4) / n; if (rnd() < 0.2) continue; const r = (w > 5 ? 15 : 12) * (0.6 + rnd() * 0.7), v = 218 + rnd() * 37; x.fillStyle = `rgb(${v - 14 | 0},${v - 5 | 0},${Math.min(255, v + 6) | 0})`; x.beginPath(); x.ellipse(x0 + (x1 - x0) * q, y0 + (y1 - y0) * q, r * 1.45, r * 0.85, Math.atan2(y1 - y0, x1 - x0), 0, 7); x.fill(); } }
    }
    // see-through texels keep a green colour, so no dark rims appear when the sheet is made smaller
    const d = x.getImageData(0, 0, N, H * 2).data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 8) { d[i] = 32; d[i + 1] = 72; d[i + 2] = 52; }
    const t = new THREE.DataTexture(new Uint8Array(d.buffer), N, H * 2, THREE.RGBAFormat); t.encoding = THREE.sRGBEncoding; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
}

// Branch cards round a trunk. reach(k): how long branches are, k of the way up
function cards({ h, base, layers, around, reach, snow = 0.62, seed = 5, wide = 0.6 }) {
    const rnd = seeded(seed), p = [], n = [], uv = [], b = [], ix = []; let v = 0; const o = new THREE.Vector3(), N = new THREE.Vector3();
    for (let i = 0; i < layers; i++) {
        const k = i / (layers - 1), y = base + (h - base) * k ** 0.92, L = reach(k), m = Math.max(3, Math.round(around * (0.35 + 0.65 * (1 - k)))), droop = 0.16 + (1 - k) * 0.24;
        for (let j = 0; j < m; j++) {
            const a = j / m * PI * 2 + i * 2.4 + rnd() * 0.5, len = L * (0.84 + rnd() * 0.28), w = len * wide * (0.9 + rnd() * 0.3) + 0.1, roll = (rnd() - 0.5) * 0.7, half = rnd() < snow ? 0.5 : 0, ca = Math.cos(a), sa = Math.sin(a), S = 3, y1 = y + (rnd() - 0.5) * 0.24;
            for (const tilt of [roll, roll + 1.15]) {
                const cr = Math.cos(tilt), sr = Math.sin(tilt), wide_ = tilt === roll ? w : w * 0.7;
                for (let s = 0; s <= S; s++) for (const e of [-1, 1]) {
                    const q = s / S, along = len * q, side = e * wide_ / 2, up = -droop * len * q * (0.35 + q * 0.75) + (1 - k) * 0 + len * 0.05 * Math.sin(q * PI);
                    o.set(ca * along - sa * side * cr, y1 + up + side * sr, sa * along + ca * side * cr); p.push(o.x, o.y, o.z);
                    N.set(ca, 1.05, sa).normalize(); n.push(N.x, N.y, N.z); uv.push(q, half + (e + 1) * 0.25); b.push(q);
                }
                for (let s = 0; s < S; s++) { const c = v + s * 2; ix.push(c, c + 1, c + 2, c + 2, c + 1, c + 3); }
                v += (S + 1) * 2;
            }
        }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('bend', new THREE.Float32BufferAttribute(b, 1)); g.setIndex(ix);
    return g;
}

// Everything needed to plant pines anywhere. One needle material, so every wood shares its shaders
export function pineKit(M) {
    const map = branchSheet();
    const sway = 'vec3 wpos = vec3(0.);\n#ifdef USE_INSTANCING\nwpos = instanceMatrix[3].xyz;\n#endif\n' + M.wind;
    // needles cover much of the screen, so they are lit at each card's corners, not at every pixel. uLeaf stands in for
    // the light they would otherwise gather from the sky's reflection map
    const needle = patch(new THREE.MeshLambertMaterial({ map, alphaTest: 0.36, side: THREE.DoubleSide }), {
        key: 'needle', parsV: 'attribute float bend; varying float vBend;\n', vert: sway, vertEnd: 'vBend = bend;', pars: 'varying float vBend; uniform float uLeaf;',
        // darker towards the trunk, where branches shade each other
        colour: 'diffuseColor.rgb *= mix(.28, 1.12, smoothstep(0., .8, vBend));',
        // low sun comes through the needles from behind
        matt: 'reflectedLight.indirectDiffuse = reflectedLight.indirectDiffuse * uLeaf + lampGlow() * diffuseColor.rgb; reflectedLight.directDiffuse += uSunFog * .16 * max(0., dot(normalize(vW - uEye), uSunDir)) * vBend * diffuseColor.rgb;',
    });
    const shade = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.36, side: THREE.DoubleSide });
    shade.onBeforeCompile = s => { s.uniforms.uTime = U.uTime; s.uniforms.uWind = U.uWind; s.vertexShader = 'attribute float bend; uniform float uTime, uWind;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + sway); };

    // the woods: two shapes, instanced
    let shapes = null;
    function plant(scene, pines, high) {
    const q = new THREE.Matrix4(), rnd = seeded(12), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
    shapes = shapes || [[cards({ h: 7.4, base: 0.9, layers: 13, around: 11, reach: k => 2.35 * (1 - k) ** 0.8 + 0.28, seed: 5 }), 7.5], [cards({ h: 9.6, base: 1.3, layers: 15, around: 9, reach: k => 1.95 * (1 - k) ** 0.75 + 0.26, seed: 15 }), 9.7]];
    shapes.forEach(([g, h], kind) => {
        // in seven slices round the village, so slices behind the camera are not drawn at all. Instanced meshes start with culling off in r128
        const post = new THREE.CylinderGeometry(0.05, 0.27, h, 7), part = (geo, sphere) => { const o = new THREE.BufferGeometry(); for (const n in geo.attributes) o.setAttribute(n, geo.attributes[n]); o.setIndex(geo.index); o.boundingSphere = sphere; return o; };
        for (let slice = 0; slice < 7; slice++) {
            const list = pines.filter((t, i) => i % 2 === kind && Math.floor((Math.atan2(t.x, t.z) / (Math.PI * 2) + 0.5) * 6.999) === slice); if (!list.length) continue;
            const box = new THREE.Box3(); for (const t of list) { const y = high(t.x, t.z); box.expandByPoint(new THREE.Vector3(t.x - 4, y - 1, t.z - 4)); box.expandByPoint(new THREE.Vector3(t.x + 4, y + h * t.s * 1.2, t.z + 4)); }
            const sphere = box.getBoundingSphere(new THREE.Sphere()), leaves = new THREE.InstancedMesh(part(g, sphere), needle, list.length), trunk = new THREE.InstancedMesh(part(post, sphere), M.trunk, list.length);
            list.forEach((t, i) => { const y = high(t.x, t.z) - 0.1; q.compose(new THREE.Vector3(t.x, y, t.z), new THREE.Quaternion().setFromAxisAngle(up, t.spin), new THREE.Vector3(t.s, t.s * (0.92 + rnd() * 0.22), t.s)); leaves.setMatrixAt(i, q); const c = 0.78 + rnd() * 0.4; leaves.setColorAt(i, col.setRGB(c * (0.92 + rnd() * 0.16), c, c * (0.94 + rnd() * 0.12))); trunk.setMatrixAt(i, q.multiply(new THREE.Matrix4().makeTranslation(0, h / 2, 0))); });
            leaves.customDepthMaterial = shade; leaves.castShadow = trunk.castShadow = true; leaves.receiveShadow = true; leaves.frustumCulled = trunk.frustumCulled = true; scene.add(leaves, trunk);
        }
    });

    }
    return { map, needle, shade, plant };
}

export function buildTrees(scene, M) {
    const kit = pineKit(M), { map, needle, shade } = kit, q = new THREE.Matrix4(), rnd = seeded(12); for (const t of PINES) rnd() + rnd() + rnd() + rnd();
    kit.plant(scene, PINES, heightAt);

    // --- the great tree -----------------------------------------------------------------------------------------------
    const H = TREE.h, reach = k => 4.5 * (1 - k) ** 0.86 + 0.22, tall = k => 1.7 + (H - 1.7) * k ** 0.92, root = new THREE.Group(); root.position.set(TREE.x, 0, TREE.z); scene.add(root);
    const great = new THREE.Mesh(cards({ h: H, base: 1.7, layers: 30, around: 26, reach, snow: 0.4, seed: 3, wide: 0.46 }), needle); great.customDepthMaterial = shade; great.castShadow = great.receiveShadow = true; root.add(great);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.62, H - 0.4, 11), M.trunk); trunk.position.y = H / 2 - 0.2; trunk.castShadow = true; root.add(trunk);
    for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2, r = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.9, 6), M.trunk); r.position.set(Math.cos(a) * 0.72, 0.22, Math.sin(a) * 0.72); r.rotation.set(Math.sin(a) * 1.12, 0, -Math.cos(a) * 1.12); r.castShadow = true; root.add(r); }
    const on = (k, a, out = 0.93, down = 0.27) => { const L = reach(k) * out; return new THREE.Vector3(Math.cos(a) * L, tall(k) - L * down, Math.sin(a) * L); };

    const lights = [], rows = 380; for (let i = 0; i < rows; i++) { const k = 1 - Math.sqrt(1 - (i + 0.5) / rows * 0.985), p = on(k, i * 2.39996, 0.94 + rnd() * 0.08, 0.3); p.x += TREE.x; p.z += TREE.z; lights.push({ p, wake: k * 0.88 }); }
    const uLit = { value: 0 }, uPattern = { value: 0 };
    bulbStrings(scene, lights, { size: 0.085, colors: [0xFFC46A, 0xFFB04A, 0xFF6A4A, 0xFFD890, 0x6AB8FF, 0xFFC46A, 0x5CD08A], uniforms: { uLit, uPattern } });
    // ribbon: wound on when the tree wakes
    const turn = []; for (let i = 0; i <= 150; i++) { const k = i / 150 * 0.93; turn.push(on(k, i / 150 * PI * 2 * 5.5, 0.97, 0.24 + Math.sin(i * 0.9) * 0.02)); }
    const ribbon = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(turn), 420, 0.06, 5), M.gold); ribbon.scale.y = 1; root.add(ribbon);

    // --- ornaments: forty places, six kinds to hang --------------------------------------------------------------------
    const slots = Array.from({ length: SLOTS }, (_, i) => { const k = 0.02 + (1 - Math.sqrt(1 - (i + 0.5) / SLOTS)) * 0.95, a = i * 2.39996 + 0.7, p = on(k, a, 1.0, 0.33); p.y -= 0.16; return p; });
    const bell = new THREE.LatheGeometry([[0.0, 0.2], [0.07, 0.19], [0.1, 0.1], [0.12, 0], [0.19, -0.1], [0.2, -0.13], [0.17, -0.12], [0, -0.02]].reverse().map(p => new THREE.Vector2(...p)), 18);
    const cane = new Bag(M.clay); { const c = new THREE.CatmullRomCurve3([[0, -0.34, 0], [0, 0.1, 0], [0.04, 0.22, 0], [0.13, 0.27, 0], [0.22, 0.2, 0], [0.23, 0.1, 0]].map(p => new THREE.Vector3(...p))), pts = c.getSpacedPoints(14), y = new THREE.Vector3(0, 1, 0); for (let i = 0; i < 14; i++) { const d = pts[i + 1].clone().sub(pts[i]); cane.add(new THREE.CylinderGeometry(0.045, 0.045, d.length() * 1.12, 8), new THREE.Matrix4().compose(pts[i].clone().add(pts[i + 1]).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(y, d.normalize()), new THREE.Vector3(1, 1, 1)), { color: i % 2 ? 0xF7F1EA : 0xC4272E, snow: 0 }); } }
    const biscuit = new Bag(M.clay); { const s = new THREE.Shape(); for (let i = 0; i <= 10; i++) { const a = i * PI / 5 + PI / 2, r = i % 2 ? 0.12 : 0.25; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } biscuit.add(new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }), new THREE.Matrix4(), { color: 0xB06A34, snow: 0 }); for (let i = 0; i < 5; i++) { const a = i * PI * 0.4 + PI / 2; for (const z of [-0.035, 0.085]) biscuit.add(new THREE.SphereGeometry(0.028, 8, 6), new THREE.Matrix4().makeTranslation(Math.cos(a) * 0.17, Math.sin(a) * 0.17, z), { color: 0xFFF6EA, snow: 0 }); } }
    const drop = new THREE.LatheGeometry([[0, 0.24], [0.03, 0.2], [0.13, 0.07], [0.16, -0.03], [0.11, -0.13], [0.03, -0.24], [0, -0.33]].reverse().map(p => new THREE.Vector2(...p)), 18), blue = M.glass.clone(); patch(blue, { key: 'bare' }); blue.color.copy(lin(0x3C84D8));
    const kinds = [[new THREE.SphereGeometry(0.19, 20, 14), M.glass], [new THREE.SphereGeometry(0.18, 20, 14), M.gold], [bell, M.silver], [cane.mesh().geometry, M.clay], [biscuit.mesh().geometry, M.clay], [drop, blue]].map(([g, m]) => { const o = new THREE.InstancedMesh(g, m, SLOTS); o.castShadow = false; o.frustumCulled = false; o.count = 0; root.add(o); return o; });
    const caps = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.035, 0.05, 0.07, 8), M.gold, SLOTS); caps.count = 0; caps.frustumCulled = false; root.add(caps);

    // the glowing ornament, once it hangs there
    const heart = new THREE.Mesh(new THREE.SphereGeometry(0.34, 24, 18), patch(new THREE.MeshStandardMaterial({ color: lin(0xFFB45A), roughness: 0.12, metalness: 0.1 }), { key: 'heart', emit: 'float hr = pow(1. - abs(dot(normalize(vNormal), normalize(vViewPosition))), 1.6); totalEmissiveRadiance += mix(vec3(3.4, 1.7, .55), vec3(1.3, .42, .12), hr) * (.85 + .15 * sin(uTime * 2.2));' }));
    heart.position.copy(on(0.24, PI / 2, 1.04, 0.3)); heart.visible = false; root.add(heart);
    const big = new THREE.Vector3(1.5, 1.5, 1.5), dress = tree => {
        const n = kinds.map(() => 0); let c = 0;
        slots.forEach((p, i) => { const k = +tree[i]; if (!k) return; const o = kinds[k - 1]; q.makeRotationY(Math.atan2(p.x, p.z)); q.scale(big); q.setPosition(p); o.setMatrixAt(n[k - 1]++, q); if (k <= 3 || k === 6) { q.makeScale(1.5, 1.5, 1.5); q.setPosition(p.x, p.y + (k === 6 ? 0.37 : 0.29), p.z); caps.setMatrixAt(c++, q); } });
        kinds.forEach((o, k) => { o.count = n[k]; o.instanceMatrix.needsUpdate = true; }); caps.count = c; caps.instanceMatrix.needsUpdate = true;
    };
    return {
        kit, root, slots, dress, heart, uLit, uPattern, needle, sheet: map,
        world: i => slots[i].clone().add(root.position),
        update(lit) { ribbon.visible = lit > 0.02; ribbon.geometry.setDrawRange(0, Math.floor(ribbon.geometry.index.count * Math.min(1, lit * 1.05) / 3) * 3); heart.visible = lit > 0; },
    };
}

// Wreaths on doors, swags on the gate: the same branch cards bent into rings
export function buildGarlands(scene, list, needle, M) {
    const p = [], n = [], uv = [], b = [], v = new THREE.Vector3(), N = new THREE.Vector3(), rnd = seeded(23), red = new Bag(M.clay);
    const card = (m, at, dir, out, len, w) => { const side = new THREE.Vector3().crossVectors(dir, out).normalize(), h = rnd() < 0.35 ? 0.5 : 0, c = [[0, -1], [0, 1], [1, -1], [1, -1], [0, 1], [1, 1]]; for (const [q, e] of c) { v.copy(at).addScaledVector(dir, len * q).addScaledVector(side, e * w / 2).addScaledVector(out, q * 0.05).applyMatrix4(m); p.push(v.x, v.y, v.z); N.copy(out).applyMatrix4(new THREE.Matrix4().extractRotation(m)).normalize(); n.push(N.x, N.y + 0.25, N.z); uv.push(q, h + (e + 1) * 0.25); b.push(0.5 + q * 0.5); } };
    for (const g of list) {
        const Z = new THREE.Vector3(0, 0, 1);
        if (g.kind === 'wreath') { for (let i = 0; i < 34; i++) { const a = i / 34 * PI * 2, at = new THREE.Vector3(Math.cos(a) * 0.32, Math.sin(a) * 0.32, 0.03 + (i % 3) * 0.02), d = new THREE.Vector3(-Math.sin(a) + Math.cos(a) * (i % 2 ? 0.55 : -0.4), Math.cos(a) + Math.sin(a) * (i % 2 ? 0.55 : -0.4), 0).normalize(); card(g.m, at, d, Z, 0.3, 0.2); } for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2 + 0.3; red.add(new THREE.SphereGeometry(0.035, 7, 5), g.m.clone().multiply(new THREE.Matrix4().makeTranslation(Math.cos(a) * 0.33, Math.sin(a) * 0.33, 0.12)), { color: 0xC4272E, snow: 0 }); } for (const s of [-1, 1]) red.add(new THREE.TorusGeometry(0.09, 0.03, 6, 10), g.m.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(s * 0.09, -0.34, 0.12), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, s * -0.4)), new THREE.Vector3(1.2, 0.8, 1))), { color: 0xC4272E, snow: 0 }); }
        if (g.kind === 'swag') for (let i = 0; i < 90; i++) { const u = i / 90, x = (u - 0.5) * g.w, y = -Math.sin((u * 4 % 1) * PI) * 0.3, a = rnd() * PI * 2; card(g.m, new THREE.Vector3(x, y, 0.1), new THREE.Vector3(0.75, Math.sin(a) * 0.6, Math.cos(a) * 0.4).normalize(), new THREE.Vector3(0, 0.4, 1).normalize(), 0.42, 0.26); }
        if (g.kind === 'bow') for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; card(g.m, new THREE.Vector3(Math.cos(a) * 0.05, 0.05, Math.sin(a) * 0.05), new THREE.Vector3(Math.cos(a) * 0.55, -0.75, Math.sin(a) * 0.55).normalize(), new THREE.Vector3(Math.cos(a), 0.2, Math.sin(a)), 0.36, 0.2); }
    }
    const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', p, 3], ['normal', n, 3], ['uv', uv, 2], ['bend', b, 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s));
    const o = new THREE.Mesh(g, needle); o.receiveShadow = true; scene.add(o, red.mesh());
}
