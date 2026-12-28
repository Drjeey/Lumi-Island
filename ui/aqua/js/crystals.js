// The Crystal Caves, drawn: the hollow hill, everything that glows in it, mirrors and the light between them.
// It also says which lights are near enough to colour the rock: sea.js gives those to every material.
import { floorAt, noise, random, smooth, CAVES, inCaves, LAKE, LEDGE, PEOPLE } from './world.js';
import { rockface, buried, hollow, underHill, PUZZLES, MIRRORS, CURTAIN, SEAL, GREAT, COLORS, CLUSTERS, GEMS, HOARD, FALL, GLOWING, THREADS, SNAILS, snailAt } from './caves.js';
import { sea, moving, FRONT_LAYER, GLOWS, LIGHT } from './sea.js';
import { mat, C, join, at, tint, scatter, SWAY } from './scenery.js';
import { skin, ROCK } from './surface.js';

const THREE = window.THREE, PI = Math.PI, W = 0xffffff;
const V = (more = {}) => mat(W, 0.8, { vertexColors: true, ...more });
const ball = (r, n = 12) => new THREE.SphereGeometry(r, n, Math.ceil(n * 0.7)), tube = (a, b, h, n = 12) => new THREE.CylinderGeometry(a, b, h, n), slab = (x, y, z) => new THREE.BoxGeometry(x, y, z);

// Crystal: it glows in its own colour, more towards its edges, as if the light sat inside
const shining = [];
function crystalMat(power) {
    const m = new THREE.MeshStandardMaterial({ color: W, roughness: 0.22, vertexColors: true, flatShading: true, emissive: W, emissiveIntensity: power }), was = m.onBeforeCompile;
    m.onBeforeCompile = s => { was(s); s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `vec3 flat_ = normalize(cross(dFdx(vSea), dFdy(vSea))); flat_ *= sign(dot(flat_, uEye - vSea));
        float rim = 1.0 - abs(dot(normalize(vViewPosition), normal)), facet = 0.62 + 0.42 * sin(dot(flat_, vec3(5.3, 2.7, 7.1)));
        // cloudy veins that seem to lie inside: they slide a little as you pass
        vec3 in_ = vSea - normalize(uEye - vSea) * 0.5; float vein = texture2D(uNoise, vec2(dot(in_.xz, vec2(0.31, 0.23)), in_.y * 0.07 + in_.x * 0.05)).a * 0.65 + texture2D(uNoise, in_.zy * vec2(0.4, 0.13)).a * 0.35;
        float deep_ = facet * mix(0.62, 1.4, smoothstep(0.32, 0.66, vein)); diffuseColor.rgb *= deep_;
        totalEmissiveRadiance *= vColor * (deep_ * 0.55 + 1.1 * rim * rim);`); };
    m.customProgramCacheKey = () => 'crystal'; shining.push(m); return m;
}
// One six-sided stone with a point, standing on y = 0
function shard(r, h) { return new THREE.LatheGeometry([[r * 0.72, 0], [r, h * 0.2], [r * 0.9, h * 0.74], [0.001, h]].map(p => new THREE.Vector2(...p)), 6); }
// Stones leaning out of one foot, dark below and pale at the tips
function bunch(seed, n) {
    const r = random(seed), parts = [[shard(0.34, 2.1), W, at(0, 0, 0, 0.08, 0, -0.05)]];
    for (let i = 0; i < n; i++) { const a = i / n * PI * 2 + r() * 0.6, lean = 0.4 + r() * 0.5, h = 0.8 + r() * 0.9; parts.push([shard(0.13 + r() * 0.14, h), W, at(Math.sin(a) * 0.2, 0, Math.cos(a) * 0.2, 0, a, 0).multiply(at(0, 0, 0, lean))]); }
    return shade(join(parts), 2.1);
}
function shade(g, tall) { const p = g.attributes.position, c = g.attributes.color; for (let i = 0; i < p.count; i++) { const u = Math.min(1, Math.max(0, p.getY(i) / tall)), k = 0.34 + u * 0.66; c.setXYZ(i, k + u * u * 0.18, k + u * u * 0.18, k + u * u * 0.18); } return g; }

// The rock: like the other stones of the lagoon outside, slate and violet with pale veins inside
function hill() {
    const n = rockface.pos.length / 3, whole = new THREE.BufferGeometry(); whole.setAttribute('position', new THREE.BufferAttribute(rockface.pos, 3)); whole.setIndex(new THREE.BufferAttribute(rockface.index, 1)); whole.computeVertexNormals();
    const p = rockface.pos, nor = whole.attributes.normal.array, col = new Float32Array(n * 3), deep = new Float32Array(n);
    const stone = C(0x8E8AA6), dark = C(0x5E5C7C), pale = C(0xCFC6C4), moss = C(0x7DAE74), grass = C(0x8ECF6B), pink = C(0xD98BA6), slate = C(0x9C99D6), ink = C(0x5C5A98), teal = C(0x5CA6C0), plum = C(0xB47FC8), vein = C(0xBFEFFF);
    for (let i = 0; i < n; i++) {
        const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2], up = nor[i * 3 + 1], a = noise(x * 0.7 + y * 0.8, z * 0.7, 71), b = noise(x * 0.2 + 5, z * 0.2 + y * 0.25, 72), inner = deep[i] = smooth(0.25, 1.3, buried(x, y, z));
        let k = tint(dark, stone, 0.35 + a * 0.8);
        k = y > 0.3 ? tint(tint(k, pale, 0.45), tint(moss, grass, a), smooth(0.45, 0.85, up) * 0.95) : tint(tint(k, pink, smooth(0.56, 0.78, b) * 0.7), moss, smooth(0.55, 1, up) * 0.6);
        if (inner > 0) {
            const band = 0.5 + 0.5 * Math.sin(y * 1.9 + b * 7), line = 1 - smooth(0.0, 0.035, Math.abs(noise(x * 0.31 + y * 0.2, z * 0.31 - y * 0.16, 73) - 0.5));
            let q = tint(tint(ink, slate, 0.25 + a * 0.7), band > 0.5 ? teal : plum, Math.abs(band - 0.5) * 0.75); q = tint(tint(q, ink, smooth(1, 0, y - floorAt(x, z)) * 0.5), vein, line * 0.75);
            k = tint(k, q, inner);
        }
        col.set([k.r, k.g, k.b], i * 3);
    }
    const areas = new Map(), idx = rockface.index;
    for (let i = 0; i < idx.length; i += 3) { const a = idx[i] * 3, key = Math.floor(p[a] / 15) * 100 + Math.floor(p[a + 2] / 15) + (deep[idx[i]] > 0.5 ? 0.5 : 0); if (!areas.has(key)) areas.set(key, []); areas.get(key).push(idx[i], idx[i + 1], idx[i + 2]); }
    const material = skin(mat(W, 0.95, { vertexColors: true }), ROCK);
    return [...areas.values()].map(list => {
        const map = new Map(), pos = [], nn = [], cc = [], index = list.map(i => { if (!map.has(i)) { map.set(i, map.size); for (let c = 0; c < 3; c++) { pos.push(p[i * 3 + c]); nn.push(nor[i * 3 + c]); cc.push(col[i * 3 + c]); } } return map.get(i); });
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3)); g.setIndex(index);
        const m = new THREE.Mesh(g, material); m.castShadow = m.receiveShadow = true; return m;
    });
}

export function gemMesh(i) {
    const parts = [[new THREE.OctahedronGeometry(0.34), W, at(0, 0, 0, 0, 0, 0, 0.8, 1.35, 0.8)]]; for (let k = 0; k < 4; k++) { const a = k / 4 * PI * 2 + i * 0.4; parts.push([new THREE.OctahedronGeometry(0.15), 0xDDDDDD, at(Math.sin(a) * 0.3, -0.12 + (k % 2) * 0.16, Math.cos(a) * 0.3, 0, a, 0.5, 0.7, 1.5, 0.7)]); }
    const g = join(parts), c = g.attributes.color, own = C(GEMS[i].color); for (let k = 0; k < c.count; k++) c.setXYZ(k, c.getX(k) * own.r, c.getY(k) * own.g, c.getZ(k) * own.b);
    return new THREE.Mesh(g, crystalMat(1.1));
}
export function snailMesh() {
    const parts = [[ball(0.3, 14), 0xBFA8E8, at(0, 0.14, 0.05, 0, 0, 0, 0.8, 0.5, 1.7)], [ball(0.24, 14), 0xCDB8F2, at(0, 0.34, 0.52, 0, 0, 0, 0.85, 1, 0.8)]], gems = [];
    for (const s of [-1, 1]) parts.push([tube(0.025, 0.035, 0.28, 6), 0xCDB8F2, at(s * 0.1, 0.62, 0.56, 0.15, 0, -s * 0.25)], [ball(0.07, 9), W, at(s * 0.14, 0.77, 0.58)], [ball(0.045, 7), 0x1C1C1E, at(s * 0.145, 0.775, 0.625)], [ball(0.04, 6), 0xFFB0D0, at(s * 0.17, 0.32, 0.67)]);
    for (let i = 0; i < 26; i++) { const a = i * 0.42, d = 0.36 - i * 0.0125; for (const s of [0]) parts.push([ball(0.19 - i * 0.0045, 9), i % 4 < 2 ? 0x6E5AA8 : 0x9A82D8, at(s, 0.5 + Math.sin(a) * d, -0.12 - Math.cos(a) * d, 0, 0, 0, 1.35, 1, 1)]); }
    for (const [x, y, z, h, a, b] of [[0, 0.82, -0.1, 0.5, 0, 0], [0.14, 0.76, -0.24, 0.36, -0.5, -0.4], [-0.15, 0.76, -0.2, 0.34, -0.3, 0.5], [0.05, 0.78, 0.08, 0.28, 0.5, -0.1]]) gems.push([shard(0.085, h), [0x7FF5E8, 0xFFA8E0, 0xC8A8FF, 0xFFD890][gems.length], at(x, y, z, a, 0, b)]);
    const g = new THREE.Group(); g.add(new THREE.Mesh(join(parts), V()), new THREE.Mesh(join(gems), crystalMat(0.9))); return g;
}

export function buildCaves(scene, addStill, facts) {
    const r = random(505), add = (o, layer) => { if (layer) o.traverse(m => m.layers.set(layer)); scene.add(o); return o; };
    hill().forEach(addStill);
    const put = (more, ...parts) => { const m = new THREE.Mesh(join(parts), V(more)); m.receiveShadow = true; addStill(m); return m; };

    // --- crystals, plants, threads of light ---
    const grown = crystalMat(0.5), kinds = [bunch(11, 5), bunch(23, 7), bunch(37, 4)], spots = [[], [], []];
    CLUSTERS.forEach((c, i) => { spots[i % 3].push({ x: c.x, y: c.y, z: c.z, turn: r() * 6.28, rx: c.top ? PI : 0, s: c.size * 1.25, color: C(COLORS[c.color]) }); });
    scatter(kinds.map((k, i) => [k, spots[i]]), grown).forEach(addStill);
    const plant = [
        // a round cap on a stem, a curl of fern, a stalk with a lantern
        join([[tube(0.045, 0.07, 0.5, 7), 0x8088C8, at(0, 0.25, 0)], [new THREE.SphereGeometry(0.26, 14, 7, 0, PI * 2, 0, PI / 2), W, at(0, 0.44, 0, 0, 0, 0, 1, 0.8, 1)], [tube(0.03, 0.045, 0.28, 6), 0x8088C8, at(0.22, 0.14, 0.08)], [new THREE.SphereGeometry(0.15, 11, 6, 0, PI * 2, 0, PI / 2), W, at(0.22, 0.25, 0.08, 0, 0, 0, 1, 0.8, 1)], [tube(0.02, 0.035, 0.18, 6), 0x8088C8, at(-0.16, 0.09, -0.1)], [new THREE.SphereGeometry(0.1, 10, 5, 0, PI * 2, 0, PI / 2), W, at(-0.16, 0.16, -0.1)]]),
        join(Array.from({ length: 6 }, (_, i) => { const a = i / 6 * PI * 2, path = new THREE.CatmullRomCurve3([[0, 0, 0], [0.16, 0.42, 0], [0.42, 0.72, 0], [0.62, 0.66, 0], [0.6, 0.5, 0]].map(p => new THREE.Vector3(...p))); return [new THREE.TubeGeometry(path, 9, 0.028, 5), i % 2 ? 0xB8C8FF : W, at(0, 0, 0, 0, a, 0, 0.8 + (i % 3) * 0.15)]; })),
        join([[tube(0.018, 0.035, 1.1, 6), 0x7078B8, at(0, 0.55, 0)], [ball(0.11, 10), W, at(0, 1.16, 0, 0, 0, 0, 0.9, 1.3, 0.9)], [tube(0.012, 0.025, 0.72, 5), 0x7078B8, at(0.12, 0.35, 0.06, 0, 0, -0.18)], [ball(0.075, 9), W, at(0.185, 0.74, 0.06, 0, 0, 0, 0.9, 1.3, 0.9)]]),
    ];
    const leafy = moving(V({ side: THREE.DoubleSide, emissive: W, emissiveIntensity: 0.62 }), 'glowplant', SWAY.replace(/AMOUNT/g, '0.05'), '', true), hook = leafy.onBeforeCompile;
    leafy.onBeforeCompile = s => { hook(s); s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= vColor * vColor;'); };
    const tones = [0x5CF0E0, 0xFF8FD8, 0x8FA8FF, 0xB8FF8A].map(C);
    scatter(plant.map((g, k) => [g, GLOWING.filter(p => p.kind === k).map(p => ({ ...p, color: tones[p.color] }))]), leafy, { sways: true }).forEach(addStill);
    const bead = join([[tube(0.008, 0.008, 1, 3), 0x9FE8FF, at(0, 0.5, 0)], ...Array.from({ length: 6 }, (_, i) => [new THREE.OctahedronGeometry(0.036), W, at(0, 0.12 + i * 0.172, 0)])]);
    scatter([[bead, THREADS.map(p => ({ x: p.x, y: p.y, z: p.z, turn: p.phase, rx: PI, s: p.long, w: 1 / p.long, color: C(p.phase > 4.4 ? 0xFFC8F0 : p.phase > 2.2 ? 0x9FF5FF : 0xBFD0FF) }))]], leafy, { sways: true }).forEach(addStill);

    // --- the great crystal, and the ring of stones at its foot ---
    const great = crystalMat(0.3), heart = [[shard(GREAT.r, GREAT.h), 0x7FD8FF, at(GREAT.x, GREAT.y - 0.5, GREAT.z)]];
    for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2 + 0.3, lean = 0.22 + (i % 3) * 0.17, h = GREAT.h * (0.34 + (i * 7 % 5) * 0.07); heart.push([shard(0.5 + (i % 3) * 0.2, h), [0x9FB8FF, 0xC79FFF, 0x7FF0E8][i % 3], at(GREAT.x + Math.sin(a) * 1.1, GREAT.y - 0.5, GREAT.z + Math.cos(a) * 1.1, 0, a, 0).multiply(at(0, 0, 0, lean))]); }
    const whole = join(heart); { const p = whole.attributes.position, c = whole.attributes.color; for (let i = 0; i < p.count; i++) { const u = Math.min(1, Math.max(0, (p.getY(i) - GREAT.y) / GREAT.h)), k = 0.42 + u * 0.8; c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k); } }
    const body = new THREE.Mesh(whole, great); body.castShadow = true; addStill(body);

    // --- Wick's things: small lanterns along the way, a stone table with the map, and the five stands ---
    const lanterns = [[-65.6, -27.2], [-79.8, -17.6], [-88.2, -19.6], [-77.2, -25.2], [-92.4, -40.4]].map(([x, z]) => ({ x, z, y: floorAt(x, z) }));
    const wood = [], flame = [];
    for (const p of lanterns) { wood.push([tube(0.04, 0.05, 1.1, 6), 0x9A7248, at(p.x, p.y + 0.5, p.z)], [tube(0.025, 0.025, 0.4, 5), 0x9A7248, at(p.x + 0.16, p.y + 1.04, p.z, 0, 0, PI / 2)], [tube(0.12, 0.14, 0.05, 8), 0xC98B58, at(p.x + 0.32, p.y + 0.66, p.z)], [tube(0.05, 0.13, 0.08, 8), 0xC98B58, at(p.x + 0.32, p.y + 0.97, p.z)]); flame.push([ball(0.115, 10), 0xFFC860, at(p.x + 0.32, p.y + 0.81, p.z, 0, 0, 0, 1, 1.15, 1)]); }
    const table = { x: PEOPLE.wick.x - 1.2, z: PEOPLE.wick.z + 1.5 }; table.y = floorAt(table.x, table.z);
    wood.push([slab(1.5, 0.12, 1), 0x8A86B0, at(table.x, table.y + 0.75, table.z, 0, 0.6)], [tube(0.35, 0.5, 0.75, 7), 0x7470A0, at(table.x, table.y + 0.36, table.z)], [slab(1.05, 0.015, 0.7), 0xF7E9C8, at(table.x, table.y + 0.82, table.z, 0, 0.6)]);
    for (let i = 0; i < 9; i++) wood.push([slab(0.1 + r() * 0.2, 0.012, 0.03), 0x7A5A48, at(table.x + (r() - 0.5) * 0.6, table.y + 0.832, table.z + (r() - 0.5) * 0.4, 0, r() * 3)]);
    // where Vesper hangs: a bough of dead coral over the little beach
    const v = PEOPLE.vesper, bough = new THREE.CatmullRomCurve3([[1.7, -0.4, 0.6], [1.5, 1.6, 0.5], [1, 2.7, 0.3], [0, 3.05, 0], [-0.8, 2.9, -0.15]].map(([x, y, z]) => new THREE.Vector3(v.x + x, v.y + y, v.z + z)));
    wood.push([new THREE.TubeGeometry(bough, 18, 0.09, 7), 0xB9AFC8, null], [tube(0.03, 0.06, 0.8, 6), 0xB9AFC8, at(v.x + 1.25, v.y + 2.5, v.z + 0.7, 0.9)]); for (let i = 0; i < 7; i++) wood.push([ball(0.18 + r() * 0.14, 8), 0x8F8AB8, at(v.x + 1.7 + (r() - 0.5) * 0.9, v.y + 0.05, v.z + 0.6 + (r() - 0.5) * 0.9)]);
    put({}, ...wood); put({ emissive: 0xFFA83A, emissiveIntensity: 1.1 }, ...flame);

    // --- mirrors, the stones the light starts from, and the light itself ---
    const stone = [];
    for (const p of Object.values(PUZZLES)) { const y = floorAt(p.from.x, p.from.z); stone.push([tube(0.4, 0.62, p.y - y - 0.35, 7), 0x7470A0, at(p.from.x, (y + p.y - 0.35) / 2, p.from.z)], [tube(0.5, 0.4, 0.14, 7), 0xBDB6DC, at(p.from.x, p.y - 0.32, p.from.z)]); }
    for (const m of MIRRORS) stone.push([tube(0.55, 0.75, 0.35, 9), 0x7470A0, at(m.x, m.y + 0.1, m.z)], [tube(0.62, 0.62, 0.07, 18), 0xF2C46A, at(m.x, m.y + 0.3, m.z)]);
    put({}, ...stone);
    const lens = crystalMat(1.2); addStill(new THREE.Mesh(join(Object.values(PUZZLES).map(p => [new THREE.OctahedronGeometry(0.42), 0xFFF2C0, at(p.from.x, p.y, p.from.z, 0, 0.4, 0, 0.8, 1, 0.8)])), lens));
    const glass = mat(0xE8F6FF, 0.12, { metalness: 0.35, emissive: 0x9FDCFF, emissiveIntensity: 0.22 });
    const mirrors = MIRRORS.map(p => {
        const g = add(new THREE.Group()), high = PUZZLES[p.key].y - p.y, frame = [[new THREE.TorusGeometry(0.86, 0.085, 8, 32), 0xF2C46A, at(0, high, 0)], [tube(0.07, 0.1, high - 0.85, 8), 0xD8D0F0, at(0, 0.3 + (high - 0.85) / 2 - 0.1, 0)]];
        for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; frame.push([new THREE.OctahedronGeometry(0.11), 0xBFF4FF, at(Math.sin(a) * 0.97, high + Math.cos(a) * 0.97, 0)]); }
        const disc = new THREE.Mesh(tube(0.82, 0.82, 0.06, 32), glass); disc.rotation.x = PI / 2; disc.position.y = high; const f = new THREE.Mesh(join(frame), V()); f.castShadow = disc.castShadow = true; g.add(f, disc); g.position.set(p.x, p.y, p.z); return { g, p, yaw: null, face: 0 };
    });
    const light = (frag, color) => new THREE.ShaderMaterial({ uniforms: { uTime: sea.uTime, uPower: { value: 1 }, uColor: { value: C(color) }, uLong: { value: 1 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
        vertexShader: 'varying float vF, vD, vL; void main(){ vL = position.z; vec4 v = modelViewMatrix * vec4(position, 1.0); vD = -v.z; vF = abs(dot(normalize(normalMatrix * normal), normalize(v.xyz))); gl_Position = projectionMatrix * v; }', fragmentShader: `uniform float uTime, uPower, uLong; uniform vec3 uColor; varying float vF, vD, vL; void main(){ ${frag} }` });
    const ray = new THREE.CylinderGeometry(0.15, 0.15, 1, 14, 1, true); ray.rotateX(PI / 2); ray.translate(0, 0, 0.5);
    const beams = Object.fromEntries(Object.entries({ curtain: 0xFFE6A0, crystal: 0xAFE8FF }).map(([key, color]) => [key, Array.from({ length: 13 }, () => { const m = add(new THREE.Mesh(ray, light('float run = 0.82 + 0.18 * sin(vL * uLong * 3.0 - uTime * 7.0); gl_FragColor = vec4(uColor * uPower * run * (vF * vF * vF * 0.62 + 0.05) * smoothstep(48.0, 20.0, vD), 1.0);', color)), FRONT_LAYER); m.visible = false; return m; })]));
    // daylight falling on each first stone, and through the hole in the roof into the lake
    const falls = new THREE.CylinderGeometry(0.4, 1, 1, 22, 1, true); falls.translate(0, 0.5, 0);
    const day = [...Object.values(PUZZLES).map(p => [p.from.x, p.y, p.from.z, 0.5, 4.6]), [-93.8, -11, -31.8, 2.7, 24]].map(([x, y, z, w, h], i) => { const m = add(new THREE.Mesh(falls, light(`float u = clamp(vF, 0.0, 1.0); gl_FragColor = vec4(uColor * uPower * u * u * smoothstep(46.0, 16.0, vD) * smoothstep(0.6, 5.0, vD), 1.0);`, 0xFFF0C8)), FRONT_LAYER); m.position.set(x, y, z); m.scale.set(w, h, w); m.material.uniforms.uPower.value = i < 2 ? 0.3 : 0.34; return m; });

    // --- the wall that melts, and the door of the treasure room ---
    const wall = (d, seed, colors, tall) => { const q = random(seed), parts = []; for (let i = 0; i < 26; i++) { const x = (i / 25 - 0.5) * 2 * d.half[0], h = tall * (0.75 + q() * 0.4) * Math.sqrt(Math.max(0.12, 1.05 - (x / d.half[0]) ** 2 * 0.8)); parts.push([shard(0.24 + q() * 0.14, h), colors[i % colors.length], at(x, 0, (q() - 0.5) * 0.7, (q() - 0.5) * 0.14, q() * 3, (q() - 0.5) * 0.16)]); } const m = add(new THREE.Mesh(join(parts), crystalMat(0.55))); m.position.set(d.x, d.y, d.z); m.rotation.y = d.turn; return m; };
    const curtain = wall(CURTAIN, 61, [0xFF9FE0, 0xFFC8F0, 0xD0A0FF], 5.6), seal = wall(SEAL, 62, [0x7FE0FF, 0xB89FFF, 0x9FFFE0], 6);

    // --- treasure: a chest that stands open, and the prism over it ---
    const gold = [[slab(1.5, 0.62, 0.95), 0x8A5A3A, at(0, 0.32, 0)], [slab(1.56, 0.1, 1.0), 0xF2B84B, at(0, 0.6, 0)], [new THREE.CylinderGeometry(0.5, 0.5, 1.5, 16, 1, false, 0, PI), 0x9A6844, at(0, 0.78, -0.62, 0, PI, PI / 2)], [ball(0.66, 16), 0xFFCF5A, at(0, 0.5, 0, 0, 0, 0, 1.02, 0.42, 0.62)]];
    for (let i = 0; i < 34; i++) { const a = r() * 6.28, d = 0.9 + r() * 1.1; gold.push([tube(0.11, 0.11, 0.03, 10), i % 3 ? 0xFFCF5A : 0xE8E8F4, at(Math.cos(a) * d, 0.03 + r() * 0.04, Math.sin(a) * d, r() * 0.5, 0, r() * 0.5)]); }
    const chest = new THREE.Mesh(join(gold), V({ emissive: 0xFFA83A, emissiveIntensity: 0.22 })); chest.position.set(HOARD.x, HOARD.y, HOARD.z); chest.rotation.y = HOARD.turn; add(chest);
    const prism = add(new THREE.Mesh(shade(join([[new THREE.OctahedronGeometry(0.42), W, at(0, 0, 0, 0, 0, 0, 0.8, 1.3, 0.8)]]), -1), crystalMat(1.3)));
    { const c = prism.geometry.attributes.color, p = prism.geometry.attributes.position, h = new THREE.Color(); for (let i = 0; i < c.count; i++) { h.setHSL((Math.atan2(p.getZ(i), p.getX(i)) / PI / 2 + 1) % 1, 0.9, 0.7); c.setXYZ(i, h.r, h.g, h.b); } }
    const gems = GEMS.map((g, i) => add(gemMesh(i))), shelf = GEMS.map((g, i) => { const a = 2.2 + i * 0.36, x = PEOPLE.wick.x + Math.sin(a) * 2.6 - 0.6, z = PEOPLE.wick.z + Math.cos(a) * 2.6; return { x, z, y: floorAt(x, z) + 0.85 }; });
    put({}, ...shelf.flatMap(p => [[tube(0.24, 0.34, 0.5, 7), 0x8A86B0, at(p.x, p.y - 0.65, p.z)], [tube(0.3, 0.26, 0.08, 7), 0xBDB6DC, at(p.x, p.y - 0.4, p.z)]]));
    const snails = SNAILS.map(() => add(snailMesh())), pose = {};

    // --- the falling water: a sheet that bends over the edge, and foam where it lands ---
    const sheet = new THREE.PlaneGeometry(1, 1, 10, 26), sp = sheet.attributes.position;
    for (let i = 0; i < sp.count; i++) { const u = 0.5 - sp.getY(i), s = sp.getX(i), out = Math.min(1, u * 5); sp.setXYZ(i, s * (0.75 + u * 0.4) * FALL.w, FALL.top * (1 - Math.max(0, u - 0.08) / 0.92) - 0.35 * u, -1.6 + out * 1.7 + u * 0.35 + Math.cos(s * PI) * 0.22); }
    sheet.computeVertexNormals();
    const water = add(new THREE.Mesh(sheet, new THREE.ShaderMaterial({ uniforms: sea, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vW = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }',
        fragmentShader: `varying vec2 vUv; varying vec3 vW; ${LIGHT} void main(){ float d = 1.0 - vUv.y, s = d * d * 0.35 + d * 0.5; float a = texture2D(uNoise, vec2(vUv.x * 0.9, s - uTime * 0.42)).a, b = texture2D(uNoise, vec2(vUv.x * 2.3 + 0.4, s * 0.7 - uTime * 0.6)).a, f = smoothstep(0.34, 0.72, a * 0.6 + b * 0.5);
            float edge = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x); vec3 c = mix(vec3(0.36, 0.66, 0.9), vec3(0.97, 1.0, 1.0), f + d * 0.25); gl_FragColor = vec4(throughWater(c * 1.25, vW, 0.0), edge * (0.42 + 0.5 * f)); }` })));
    water.position.set(FALL.x, 0, FALL.z); water.rotation.y = FALL.turn;

    // --- which lights are near. The nearest few colour the rock; each fades before another takes its place ---
    const sources = [...CLUSTERS.map(c => ({ x: c.x, y: c.y + (c.top ? -1.4 : 1.3) * c.size, z: c.z, r: 6.5 + c.size * 3, c: C(COLORS[c.color]), k: 0.95 })), ...lanterns.map(p => ({ x: p.x, y: p.y + 1, z: p.z, r: 6, c: C(0xFFB85A), k: 0.75, steady: true })), { x: GREAT.x, y: -4.5, z: GREAT.z, r: 15, c: C(0x8FD0FF), k: 0.9, great: true }, { x: GREAT.x, y: 3, z: GREAT.z, r: 15, c: C(0xA8B8FF), k: 0.85, great: true }, { x: HOARD.x, y: HOARD.y + 1.6, z: HOARD.z, r: 7, c: C(0xFFC860), k: 0.9, steady: true }, { x: -94, y: 3, z: -31.8, r: 9, c: C(0xFFF0D0), k: 0.6, steady: true }];
    const order = sources.map((s, i) => i), away = new Float32Array(sources.length);
    let awake = facts.has('crystal') ? 1 : 0, melt = facts.has('curtain') ? 1 : 0, slid = facts.has('crystal') ? 1 : 0, stoneGlow = 0;
    const flash = { curtain: 0, crystal: 0 };
    return {
        get awake() { return awake; },
        // Fills in the lights of the sea. cave: 0 outside to 1 under the hill, dark: in the trench, lumi: where the glow stone is
        shineOn(t, eye, cave, dark, lumi, dt, facts) {
            const want = facts.has('glow') ? Math.max(cave * 0.8, dark) : 0; stoneGlow += (want - stoneGlow) * (1 - Math.exp(-dt * 2)); sea.uGlowOn.value = cave > 0.01 || stoneGlow > 0.01 ? 1 : 0;
            if (!sea.uGlowOn.value) return;
            sea.uGlows.value[0].set(lumi.x, lumi.y + 1.4, lumi.z, 9); sea.uGlowC.value[0].setRGB(1, 0.86, 0.66).multiplyScalar(stoneGlow * 0.5);
            sources.forEach((s, i) => { away[i] = Math.hypot(s.x - eye.x, s.y - eye.y, s.z - eye.z) - (s.great ? 6 : 0); }); order.sort((a, b) => away[a] - away[b]);
            const edge = away[order[GLOWS - 1]];
            for (let n = 1; n < GLOWS; n++) { const s = sources[order[n - 1]], k = Math.min(1, Math.max(0, (edge - away[order[n - 1]]) / 3)) * cave * s.k * (s.steady ? 1 : s.great ? 0.35 + awake * 0.85 : 0.72 + awake * 0.4) * (1 + Math.sin(t * 0.9 + order[n - 1] * 2) * 0.07); sea.uGlows.value[n].set(s.x, s.y, s.z, s.r); sea.uGlowC.value[n].copy(s.c).multiplyScalar(k); }
        },
        // game: { facts, puzzles } from story.js
        update(dt, t, eye, under, reach, game) {
            const { facts, puzzles } = game, dist = Math.hypot(CAVES.x - eye.x, CAVES.z - eye.z), here = dist < reach + 30 && (under || dist < 36), near = (p, far = reach) => here && Math.hypot(p.x - eye.x, p.z - eye.z) < far, ease = k => 1 - Math.exp(-dt * k);
            awake += ((facts.has('crystal') ? 1 : 0) - awake) * ease(0.7);
            for (const m of shining) if (m.userData.base === undefined) m.userData.base = m.emissiveIntensity;
            grown.emissiveIntensity = 0.95 + awake * 0.45 + Math.sin(t * 0.8) * 0.04; great.emissiveIntensity = 0.6 + awake * (1.1 + Math.sin(t * 0.9) * 0.14);
            if (facts.has('curtain')) melt = Math.min(1, melt + dt * 0.55); if (facts.has('crystal')) slid = Math.min(1, slid + dt * 0.4);
            curtain.visible = melt < 1 && near(CURTAIN); curtain.scale.set(1, Math.max(0.001, 1 - melt * melt), 1); curtain.material.emissiveIntensity = 1.15 + Math.sin(t * 1.6) * 0.08 + melt * 2.2;
            seal.visible = slid < 1 && near(SEAL); seal.position.y = SEAL.y - slid * slid * 6.4; seal.material.emissiveIntensity = 0.9 + Math.min(1, slid * 3) * 0.5;
            mirrors.forEach(m => {
                m.g.visible = near(m.p); const z = puzzles[m.p.key], want = z.face[m.p.i]; if (m.yaw === null) { m.yaw = m.face = want; } while (m.face % 4 !== want) m.face++;
                m.yaw += (m.face - m.yaw) * ease(6); m.g.rotation.y = m.yaw * PI / 4;
            });
            for (const key in beams) {
                const z = puzzles[key], p = PUZZLES[key], pts = z.beam.points, on = near(p.from, reach + 6); flash[key] = Math.max(0, flash[key] - dt);
                beams[key].forEach((m, i) => { m.visible = on && i < pts.length - 1; if (!m.visible) return; const a = pts[i], b = pts[i + 1], l = Math.max(0.01, Math.hypot(b.x - a.x, b.z - a.z)); m.position.set(a.x, p.y, a.z); m.rotation.y = Math.atan2(b.x - a.x, b.z - a.z); m.scale.set(1, 1, l); m.material.uniforms.uLong.value = l; m.material.uniforms.uPower.value = z.open ? 1.15 : 0.9; });
            }
            day.forEach(m => { m.visible = near(m.position, reach); });
            chest.visible = near(HOARD); prism.visible = near(HOARD) && !facts.has('hoard'); prism.position.set(HOARD.x, HOARD.y + 1.75 + Math.sin(t * 1.3) * 0.1, HOARD.z); prism.rotation.y = t * 0.8;
            gems.forEach((m, i) => { const mine = facts.has('gem:' + i), home = facts.has('done:gems'), p = mine ? shelf[i] : GEMS[i]; m.visible = near(p) && (!mine || home); m.position.set(p.x, p.y + Math.sin(t * 1.4 + i) * 0.08, p.z); m.rotation.y = t * 0.6 + i; m.scale.setScalar(mine ? 0.7 : 1.1); });
            snails.forEach((m, i) => { snailAt(i, t, pose); m.visible = near(pose); m.position.set(pose.x, pose.y - 0.02, pose.z); m.rotation.y = pose.yaw + PI; const s = 1 + Math.sin(t * 2.4 + i) * 0.04; m.scale.set(1.15, 1.15, 1.15 * s); });
            water.visible = near(FALL);
        },
    };
}
