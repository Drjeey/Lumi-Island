// The selection screen around the chosen fighter: a floor circle of its element, drifting pieces and tinted light.
// Also each fighter's signature performance, and portraits of fighters as pictures.
import { buildLumi } from './lumi-model.js';
import { PALETTE } from './fx.js';

const THREE = window.THREE;
const PI = Math.PI, TAU = PI * 2;

// Seconds: a small character moment, a surge of power, then the final pose, which settles into the idle
export const SIGN = { surge: 1.2, pose: 1.95, end: 2.9 };
export function signature(def, t) {
    if (t < SIGN.surge) return { react: { kind: def.react, t: t / SIGN.surge } };
    if (t < SIGN.pose) return { surge: (t - SIGN.surge) / (SIGN.pose - SIGN.surge) };
    return t < SIGN.end ? { pose: true } : {};
}

// The circle on the floor, drawn once in white and tinted
function circle() {
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    const g = c.getContext('2d');
    g.translate(256, 256);
    const fill = g.createRadialGradient(0, 0, 40, 0, 0, 250);
    fill.addColorStop(0, 'rgba(255,255,255,.34)'); fill.addColorStop(0.7, 'rgba(255,255,255,.1)'); fill.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = fill; g.beginPath(); g.arc(0, 0, 250, 0, TAU); g.fill();
    g.strokeStyle = '#fff';
    for (const [r, w] of [[236, 7], [214, 2], [150, 3]]) { g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); }
    g.lineWidth = 5; g.lineCap = 'round';
    for (let i = 0; i < 24; i++) {
        g.save(); g.rotate(i / 24 * TAU);
        g.beginPath(); g.moveTo(0, -214); g.lineTo(i % 2 ? 0 : 10, -232); g.stroke();
        if (i % 4 === 0) { g.beginPath(); g.moveTo(0, -196); g.lineTo(15, -173); g.lineTo(0, -158); g.lineTo(-15, -173); g.closePath(); g.stroke(); }
        g.restore();
    }
    return new THREE.CanvasTexture(c);
}

export function createStage(scene, fx, settings) {
    const disc = new THREE.Mesh(new THREE.CircleGeometry(2.7, 64), new THREE.MeshBasicMaterial({ map: circle(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    disc.rotation.x = -PI / 2; disc.position.y = 0.06;
    const light = new THREE.PointLight(0xffffff, 0, 11, 2);
    light.position.set(0, 3.2, 2.2);
    disc.visible = false;
    scene.add(disc, light);
    let wait = 0, age = 0;

    function update(dt, def) {
        const c = PALETTE[def.element];
        disc.visible = true;
        age += dt;
        disc.material.color.setHex(c.main);
        disc.material.opacity = 0.75;
        if (!settings.reducedMotion) disc.rotation.z += dt * 0.12;
        light.color.setHex(c.main); light.intensity = 1.3;
        if (settings.reducedMotion || (wait -= dt) > 0) return;
        wait = 0.09 / Math.max(0.3, settings.particles);
        const a = Math.random() * TAU, r = 1.3 + Math.random() * 1.5, dark = c.dark && Math.random() < 0.5;
        fx.spark({ x: Math.cos(a) * r, y: 0.1 + Math.random() * 0.5, z: Math.sin(a) * r * 0.8 }, { color: dark ? c.edge : Math.random() < 0.3 ? c.core : c.main, solid: dark, shape: c.shape,
            vy: 0.5 + Math.random() * 0.8, vx: -Math.sin(a) * 0.35, vz: Math.cos(a) * 0.35, life: 2 + Math.random(), size: 0.13 + Math.random() * 0.12 });
    }
    function hide() { disc.visible = false; light.intensity = 0; }
    return { update, hide };
}

// A fighter as a picture, drawn off screen. pose is what signature() returns, or nothing for standing.
export function createPortraits(renderer) {
    const scene = new THREE.Scene();
    const sun = new THREE.DirectionalLight(0xfff0e0, 0.85);
    sun.position.set(2, 4, 5);
    const back = new THREE.DirectionalLight(0xb8a8ff, 0.5);
    back.position.set(-4, 3, -3);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x60406a, 0.75), sun, back);
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
    const target = new THREE.WebGLRenderTarget(1, 1);
    const still = { x: 0, y: 0, z: 0 };

    // width and height in pixels; reach is how much of the world fits from top to bottom
    return function portrait(def, look, width, height, { pose = null, turn = 0.15, reach = 4.2 } = {}) {
        const model = buildLumi(def, look);
        scene.add(model.root);
        model.snap(turn);
        const view = { state: 'free', t: 0, move: null, moveKey: null, chain: 0, charged: 0, face: turn, vel: still, grounded: true, guard: 100, hurtFlash: 0, won: false, ...pose };
        for (let i = 0; i < 24; i++) model.animate(view, 0.1, 1.3);
        const w = width * 2, h = height * 2;  // drawn large, then shrunk, so edges stay smooth
        camera.aspect = w / h; camera.updateProjectionMatrix();
        const d = reach / 2 / Math.tan(camera.fov * PI / 360);
        camera.position.set(0, 1.35 + d * 0.1, d); camera.lookAt(0, 1.35, 0);
        target.setSize(w, h);
        const colour = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha();
        renderer.setRenderTarget(target);
        renderer.setClearColor(0x000000, 0);
        renderer.clear();
        renderer.render(scene, camera);
        const pixels = new Uint8Array(w * h * 4);
        renderer.readRenderTargetPixels(target, 0, 0, w, h, pixels);
        renderer.setRenderTarget(null);
        renderer.setClearColor(colour, alpha);
        scene.remove(model.root);
        // The materials are left to be collected: disposing them would throw their shaders away, to be built again next time
        model.root.traverse(o => { if (o.geometry) o.geometry.dispose(); for (const m of [].concat(o.material || [])) if (m.map) m.map.dispose(); });

        const big = document.createElement('canvas'), small = document.createElement('canvas'), image = new ImageData(w, h);
        big.width = w; big.height = h; small.width = width; small.height = height;
        for (let y = 0; y < h; y++) image.data.set(pixels.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);  // bottom row first
        big.getContext('2d').putImageData(image, 0, 0);
        small.getContext('2d').drawImage(big, 0, 0, width, height);
        return small.toDataURL('image/png');
    };
}
