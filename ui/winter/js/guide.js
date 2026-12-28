// Showing the way, for somebody who has never been here: a few tips that go when they are done, a gold light that leads to
// the next step, a word when a player seems lost, and which place on the map comes next. Only the last function draws.
import { BAUBLES, TREE } from './world.js';
import { has, guideOf } from './story.js';
import { ORDER, open, shards } from './realm/lands.js';
import { bearing, facing } from './radar.js';
// where to stand to reach the great tree: its middle is all trunk
const IN_FRONT = { x: TREE.x, z: TREE.z + 5 };
const PI = Math.PI, hyp = Math.hypot, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

// Which place to go to next, or nothing once the star is home
export function nextPlace(save) {
    if (has(save, 'home')) return null; if (!has(save, 'lit') || has(save, 'lost-shard')) return 'village';
    return ORDER.find(id => !has(save, id + '-shard') && (id === 'lost' ? shards(save) >= 7 : open(id, save))) || null;
}
// Where the light hangs in the village. The baubles are a hunt, so it only helps there once somebody has looked for a while
export function goalAt(save, people, me, helped) {
    const to = guideOf(save, people); if (to === TREE) return IN_FRONT; if (to || !helped || !has(save, 'shown') || has(save, 'baubles')) return to;
    const left = BAUBLES.filter(b => !has(save, 'bauble' + b.id)); return left.sort((a, b) => hyp(a.x - me.x, a.z - me.z) - hyp(b.x - me.x, b.z - me.z))[0] || null;
}
// Which way to turn, from where the camera looks: 0 is ahead, right is positive
export const turnTo = (me, to, look) => wrap(bearing(to.x - me.x, to.z - me.z) - facing(look));
export const side = a => (Math.abs(a) < 0.45 ? 'straight ahead' : Math.abs(a) > 2.4 ? 'behind you' : a > 0 ? 'to your right' : 'to your left');

// The tips, in order. `done` looks at what the player has done so far
export const TIPS = [
    { key: 'W, A, S and D walk. Hold Shift to run.', touch: 'Push the ring to walk. Push it further to run.', done: s => s.walked > 3 },
    { key: 'Drag with the mouse to look around.', touch: 'Drag anywhere on the picture to look around.', done: s => s.turned > 0.7 },
    { key: 'Follow the gold light. It always leads to the next thing to do.', touch: 'Follow the gold light. It always leads to the next thing to do.', done: s => s.near },
    { key: 'Press E to talk, pick up or open.', touch: 'Tap the gold button to talk, pick up or open.', done: s => s.used },
    { key: 'M opens the map and J the journal, if you ever wonder where to go.', touch: 'Tap the round map to travel, and Lumi’s face for the journal.', done: s => s.shown > 9 },
];
export function createTips(save) {
    const s = { walked: 0, turned: 0, near: false, used: false, shown: 0 }; let last = null;
    return {
        skip() { save.taught = TIPS.length; },
        // me and look: where Lumi and the camera are; near: standing by the next step; used: something was talked to or used
        step(dt, { me, look, near, used }) {
            if (last) { s.walked += Math.min(1, hyp(me.x - last.x, me.z - last.z)); s.turned += Math.abs(wrap(look - last.look)); } last = { x: me.x, z: me.z, look }; s.near = near; s.used = s.used || used; s.shown += dt;
            if (save.taught < TIPS.length && s.shown > 1.2 && TIPS[save.taught].done(s)) { save.taught++; s.shown = 0; s.turned = 0; return true; } return false;
        },
        text: touch => (save.taught < TIPS.length ? TIPS[save.taught][touch ? 'touch' : 'key'] : ''),
    };
}
// Somebody who gets no nearer for a while is told which way to turn
export function createNudge(wait = 40) {
    let key = '', best = Infinity, t = 0;
    return { step(dt, goal, away) { if (goal !== key || away < best - 4) { if (goal !== key) best = Infinity; key = goal; best = Math.min(best, away); t = 0; return false; } t += dt; if (t < wait) return false; t = -wait / 2; best = away; return true; } };
}
// Sentences written for a keyboard, said again for thumbs
const THUMBS = [['W pulls, S brakes, A and D steer. Hold Space to slide.', 'The ring pulls and steers, and brakes when you pull it back. Hold Slide to slide.'], ['or press R to start at the top', 'or tap To the top'], ['Press R for another go', 'Tap To the top for another go'], ['The clues are in your journal. Press J.', 'The clues are in your journal. Tap Lumi’s face.'], ['Press F, or the Throw button', 'Tap Throw'], ['Press F to throw', 'Tap Throw'], ['Hold Shift to glide', 'Push the ring further to glide']];
export const forThumbs = text => THUMBS.reduce((t, [a, b]) => t.replace(a, b), text);

// A column of light over the next step, seen over roofs and trees, and in the village the small light that goes ahead of Lumi
export function createBeacon(scene) {
    const THREE = window.THREE, root = new THREE.Group(), uK = { value: 0 }, uTime = { value: 0 };
    const mat = (vertex, fragment) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uK, uTime }, vertexShader: vertex, fragmentShader: 'varying vec2 vP; varying float vF; uniform float uK, uTime; ' + fragment });
    const V = 'varying vec2 vP; varying float vF; void main() { vP = uv; vec4 v = modelViewMatrix * vec4(position, 1.); vF = abs(dot(normalize(normalMatrix * normal), normalize(-v.xyz))); gl_Position = projectionMatrix * v; }';
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.42, 15, 20, 1, true).translate(0, 10.4, 0), mat(V, 'void main() { float a = pow(1. - vP.y, 1.6) * smoothstep(0., .1, vP.y) * vF * vF * (.86 + .14 * sin(vP.y * 40. - uTime * 3.)); gl_FragColor = vec4(vec3(1.7, 1.05, .36) * a * uK, 1.); }'));
    const ring = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4).rotateX(-PI / 2).translate(0, 0.08, 0), mat(V, 'void main() { float d = length(vP - .5) * 2., w = fract(uTime * .35); float a = smoothstep(.09, 0., abs(d - .55)) + smoothstep(.12, 0., abs(d - w)) * (1. - w); gl_FragColor = vec4(vec3(1.5, .92, .3) * a * uK, 1.); }')); beam.renderOrder = ring.renderOrder = 3;
    const wisp = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 3.2, 1.1), fog: false })), halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: spot(THREE), color: new THREE.Color(1.6, 0.95, 0.35), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); halo.scale.setScalar(1.5); wisp.add(halo);
    root.add(beam, ring); for (const o of [root, wisp]) { o.traverse(p => { p.frustumCulled = false; }); scene.add(o); } root.visible = wisp.visible = false; const v = new THREE.Vector3(); let placed = false, k = 0;
    return {
        root, wisp, reset() { placed = false; k = 0; },
        // to: {x, y, z} or nothing. lead: send the small light ahead as well (the regions have their own)
        update(dt, time, me, to, { lead, low, fx }) {
            uTime.value = time; const d = to ? hyp(to.x - me.x, to.z - me.z) : 0; k += ((to ? Math.max(0, Math.min(1, (d - 3.5) / 5)) : 0) - k) * (1 - Math.exp(-dt * 4)); uK.value = k; root.visible = k > 0.01; if (to) root.position.set(to.x, to.y, to.z); beam.scale.y = low ? 0.4 : 1;
            wisp.visible = !!to && lead; if (!wisp.visible) { placed = false; return; }
            const far = d > 4.4, u = far ? 3.4 / d : 1; v.set(me.x + (to.x - me.x) * u, far ? me.y + 1.9 : to.y + 2.6, me.z + (to.z - me.z) * u); v.y += Math.sin(time * 2.1) * 0.18; if (far) { v.x += Math.sin(time * 1.3) * 0.5; v.z += Math.cos(time * 1.1) * 0.5; }
            if (!placed) { wisp.position.set(me.x, me.y + 2, me.z); placed = true; } wisp.position.lerp(v, 1 - Math.exp(-dt * 3)); if (Math.random() < dt * 9) fx.play('mote', wisp.position.x, wisp.position.y, wisp.position.z);
        },
    };
}
function spot(THREE) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.8)'); g.addColorStop(0.3, 'rgba(255,255,255,.25)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }
