// The pond: a true mirror. The village is drawn a second time from below the ice into a smaller picture, and the ice
// shows it, broken up by cracks and frost, with darker water and bubbles seemingly below the surface.
import { POND, ICE_Y } from './world.js';
import { patch, U } from './materials.js';
const THREE = window.THREE;

const WATER = `{ vec2 p = vW.xz; float t = uTime; vec2 a = texture2D(uNoise, p * .05 + vec2(t * .010, t * .006)).rg, b = texture2D(uNoise, p * .19 - vec2(t * .021, -t * .013)).ga, c = texture2D(uNoise, p * .6 + vec2(-t * .03, t * .04)).rg; float l = length(vW - uEye), near_ = smoothstep(60., 4., l);
            vec2 w = (a - .5) * .55 + (b - .5) * .32 + (c - .5) * .22 * near_; frost = 0.; iN = normalize(vec3(w.x * uChop, 1., w.y * uChop)); iR = uThick > .5 ? .24 : .07; float swirl = smoothstep(.42, .62, a.x * .6 + b.x * .4); diffuseColor.rgb = uDeep * (.7 + .8 * swirl * (.25 + uThick)); }`;

// o: where it lies, how big, whether it is ice or water. Without o it is the village pond
export function createPond(scene, tex, o = {}) {
    const X = o.x === undefined ? POND.x : o.x, Z = o.z === undefined ? POND.z : o.z, R = o.r || POND.r, ICE = o.y === undefined ? ICE_Y : o.y, far = o.far || 52;
    const target = new THREE.WebGLRenderTarget(512, 512, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, type: THREE.HalfFloatType }), mirror = new THREE.PerspectiveCamera(), matrix = new THREE.Matrix4(), uOn = { value: 0 };
    const m = patch(new THREE.MeshStandardMaterial({ map: tex.ice.map, roughness: 1, metalness: 0 }), {
        key: o.water ? 'water' : 'pond', uniforms: { uPond: { value: new THREE.Vector3(X, Z, R) }, uDeep: { value: new THREE.Color(o.tint || 0).convertSRGBToLinear() }, uThick: { value: o.thick ? 1 : 0 }, uChop: { value: o.thick ? 0.35 : 1 }, uMirror: { value: target.texture }, uMirrorM: { value: matrix }, uNrm: { value: tex.ice.nrm }, uTrail: U.uTrail, uOn }, parsV: 'uniform mat4 uMirrorM; varying vec4 vMir;\n', vertEnd: 'vMir = uMirrorM * vec4(vW, 1.);', pars: 'uniform sampler2D uMirror, uNrm, uTrail; uniform float uOn, uThick, uChop; uniform vec3 uPond, uDeep; varying vec4 vMir; vec3 iN; float iR, frost;',
        colour: o.water ? WATER : `{ vec2 p = vW.xz * .085; vec3 e = normalize(vW - uEye); vec4 q = texture2D(uNrm, p); vec4 nn = texture2D(uNoise, vW.xz * .07), n2 = texture2D(uNoise, vW.xz * .43);
            // a second look at the texture, pushed along the view: cracks and bubbles that lie deeper than the surface
            vec3 deep = texture2D(map, p * 1.6 + e.xz / max(-e.y, .25) * .045 + .3).rgb; float bub = smoothstep(.80, .90, texture2D(uNoise, vW.xz * .6 + e.xz / max(-e.y, .25) * .16).g) * smoothstep(.5, .7, nn.a);
            float r = length(vW.xz - uPond.xy) / uPond.z; frost = clamp(smoothstep(.50, .74, nn.r * .62 + n2.r * .36 + smoothstep(.72, 1.02, r) * .5), 0., 1.) * .92;
            diffuseColor.rgb = mix(diffuseColor.rgb * diffuseColor.rgb * .55 + deep * deep * .16 + bub * vec3(.10, .14, .16), vec3(.70, .79, .90), frost); iR = mix(q.b, .85, frost); iN = normalize(vec3((q.x * 2. - 1.) * .3, 1., (q.y * 2. - 1.) * .3)); }`,
        rough: 'roughnessFactor = iR;', normal: 'normal = normalize((viewMatrix * vec4(iN, 0.)).xyz);',
        lightEnd: `{ vec3 e = normalize(uEye - vW); float f = .05 + .95 * pow(1. - max(dot(e, iN), 0.), 4.); vec2 uv = vMir.xy / vMir.w + iN.xz * ${o.water ? '.09' : '.035'}; vec3 s = texture2D(uMirror, uv).rgb * .44; s += texture2D(uMirror, uv + vec2(.004, .003)).rgb * .28 + texture2D(uMirror, uv - vec2(.003, .005)).rgb * .28;
            reflectedLight.indirectSpecular = mix(reflectedLight.indirectSpecular, s * f * 1.25, uOn * (1. - frost)); reflectedLight.indirectDiffuse *= mix(1., 1. - f, uOn * (1. - frost)); }`,
    });
    let g = o.shape; if (!g) { g = new THREE.CircleGeometry(R + 2.4, 56); g.rotateX(-Math.PI / 2); } const uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + X) * 0.085, (p.getZ(i) + Z) * 0.085);
    const ice = new THREE.Mesh(g, m); ice.position.set(X, ICE, Z); ice.receiveShadow = true; scene.add(ice);
    const sphere = new THREE.Sphere(new THREE.Vector3(X, ICE, Z), R + 1), frustum = new THREE.Frustum(), pm = new THREE.Matrix4(), plane = new THREE.Plane(), clip = new THREE.Vector4(), q = new THREE.Vector4(); let n = 0;
    return {
        ice,
        dispose() { target.dispose(); m.dispose(); g.dispose(); },
        resize(size) { target.setSize(size, size); },
        // Only when the pond is on screen and close enough to matter; every other frame unless `each`
        render(renderer, camera, { on, each, hide }) {
            pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); frustum.setFromProjectionMatrix(pm);
            const see = on && frustum.intersectsSphere(sphere) && camera.position.distanceTo(sphere.center) < far; uOn.value = see ? 1 : 0;
            if (!see || (!each && n++ % 2)) return false;
            const e = camera.position; mirror.position.set(e.x, 2 * ICE - e.y, e.z); mirror.up.set(0, -1, 0);
            const d = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion); mirror.lookAt(e.x + d.x, 2 * ICE - e.y - d.y, e.z + d.z); mirror.near = camera.near; mirror.far = camera.far; mirror.updateMatrixWorld(); mirror.projectionMatrix.copy(camera.projectionMatrix);
            matrix.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(mirror.projectionMatrix).multiply(mirror.matrixWorldInverse);
            // cut away everything below the ice by leaning the near plane onto it
            plane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, ICE - 0.02, 0)).applyMatrix4(mirror.matrixWorldInverse); clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant); const P = mirror.projectionMatrix.elements;
            q.set((Math.sign(clip.x) + P[8]) / P[0], (Math.sign(clip.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]); clip.multiplyScalar(2 / clip.dot(q)); P[2] = clip.x; P[6] = clip.y; P[10] = clip.z + 1; P[14] = clip.w;
            const was = hide.map(o => o.visible); hide.forEach(o => { o.visible = false; }); ice.visible = false; const eye = U.uEye.value.clone(); U.uEye.value.copy(mirror.position); const shadows = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
            renderer.setRenderTarget(target); renderer.clear(); renderer.render(scene, mirror); renderer.setRenderTarget(null);
            renderer.shadowMap.autoUpdate = shadows; U.uEye.value.copy(eye); ice.visible = true; hide.forEach((o, i) => { o.visible = was[i]; });
            return true;
        },
    };
}
