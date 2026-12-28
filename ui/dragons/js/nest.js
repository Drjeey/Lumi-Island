// The stone nest and the egg: where the egg is, how warm it looks, and the shell it leaves behind.
import { heightAt, NEST, EGG_HOME } from './world.js';

const THREE = window.THREE, PI = Math.PI;

// shell speckles, and cracks that glow from inside; more of them as it warms
function paint(cracks) {
    let seed = 23; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const make = draw => { const c = document.createElement('canvas'); c.width = 256; c.height = 128; draw(c.getContext('2d')); return new THREE.CanvasTexture(c); };
    const lines = Array.from({ length: cracks }, () => { let x = rnd() * 256, y = 25 + rnd() * 60; return Array.from({ length: 7 }, () => [x += (rnd() - 0.5) * 26, y += rnd() * 14 - 5]); });
    const trace = (x, colour, width) => { x.strokeStyle = colour; x.lineWidth = width; for (const l of lines) { x.beginPath(); l.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.stroke(); } };
    const shell = make(x => {
        x.fillStyle = '#8A5A3C'; x.fillRect(0, 0, 256, 128);
        for (let i = 0; i < 420; i++) { x.fillStyle = `rgba(${rnd() < 0.6 ? '45,18,10' : '232,196,140'},${0.2 + rnd() * 0.5})`; x.beginPath(); x.arc(rnd() * 256, rnd() * 128, 0.6 + rnd() * 3, 0, PI * 2); x.fill(); }
        trace(x, '#2A0E06', 3);
    });
    const glow = make(x => { x.fillStyle = '#000'; x.fillRect(0, 0, 256, 128); trace(x, '#FFB04A', 1.6); });
    return { shell, glow };
}

export function buildNest(scene) {
    const y = heightAt(NEST.x, NEST.z), g = new THREE.Group(); g.position.set(NEST.x, y, NEST.z); scene.add(g);
    const mat = (color, roughness = 0.9, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
    const add = (parent, geometry, material, x, py, z) => { const o = new THREE.Mesh(geometry, material); o.position.set(x, py, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
    const stone = new THREE.DodecahedronGeometry(0.27, 0), rock = mat(0x6A615A), twig = mat(0x4A3726), stick = new THREE.CylinderGeometry(0.03, 0.045, 0.95, 5);
    for (let i = 0; i < 11; i++) { const a = i / 11 * PI * 2; const o = add(g, stone, rock, Math.cos(a) * 0.82, 0.12, Math.sin(a) * 0.82); o.rotation.set(i, i * 2, i * 3); o.scale.setScalar(0.8 + (i % 3) * 0.2); }
    for (let i = 0; i < 26; i++) { const a = i * 2.4, o = add(g, stick, twig, Math.cos(a) * 0.42, 0.14 + (i % 4) * 0.035, Math.sin(a) * 0.42); o.rotation.set(PI / 2, 0, a + (i % 5) * 0.2); }
    const coals = add(g, new THREE.CircleGeometry(0.55, 20), new THREE.MeshBasicMaterial({ color: 0xFF7A24, transparent: true, opacity: 0.3 }), 0, 0.07, 0); coals.rotation.x = -PI / 2;

    const outline = Array.from({ length: 17 }, (_, i) => { const t = i / 16 * PI; return new THREE.Vector2(Math.max(0.001, Math.sin(t) * (0.34 + 0.04 * Math.cos(t))), -Math.cos(t) * 0.45); });
    const shape = new THREE.LatheGeometry(outline, 24), stages = [paint(0), paint(5), paint(11)];
    const skin = mat(0xffffff, 0.45, { map: stages[0].shell, emissive: 0xffffff, emissiveMap: stages[0].glow, metalness: 0.1 });
    const egg = new THREE.Mesh(shape, skin); egg.castShadow = true; scene.add(egg);
    // the bottom of the shell stays in the nest afterwards
    const shellHalf = add(g, new THREE.LatheGeometry(outline.slice(0, 8), 24), mat(0xB08662, 0.6, { side: THREE.DoubleSide }), 0.35, 0.45, -0.25);
    shellHalf.rotation.z = 0.35;
    let stage = 0;

    return {
        egg,
        update(time, save, lumi, waiting, calm) {
            shellHalf.visible = save.egg === 'hatched';
            egg.visible = lumi.egg || save.egg === 'nest' || waiting;
            coals.material.opacity = 0.18 + (save.egg === 'nest' ? save.warmth / 250 : 0);
            if (!egg.visible) return;
            const next = save.egg !== 'nest' ? 0 : save.warmth >= 70 ? 2 : save.warmth >= 35 ? 1 : 0;
            if (next !== stage) { stage = next; skin.map = stages[next].shell; skin.emissiveMap = stages[next].glow; }
            egg.rotation.set(0, 0, 0);
            if (lumi.egg) egg.position.set(lumi.x + Math.sin(lumi.yaw) * 1.05, lumi.y + 0.95, lumi.z + Math.cos(lumi.yaw) * 1.05);
            else if (waiting) egg.position.set(EGG_HOME.x, heightAt(EGG_HOME.x, EGG_HOME.z) + 0.45, EGG_HOME.z);
            else {
                egg.position.set(NEST.x, y + 0.6, NEST.z);
                if (save.warmth >= 60 && !calm) egg.rotation.z = Math.sin(time * 14) * Math.max(0, Math.sin(time * 2.1)) * (save.warmth - 55) / 260;
            }
        },
    };
}
