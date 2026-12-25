// The end of the story, in the village square: the Heart flies to the top of the tree and becomes the star, friends from every
// region stand round it, and small spirits circle the branches. Also the map post, the gift post, and a gift under the tree.
import { TREE, MAP_POST, MAILBOX, GIFT, groundAt } from './world.js';
import { GUESTS, guestOf } from './story.js';
import { U, lin, patch } from './materials.js';
import { Bag, box } from './bag.js';
import { place, boardMaterial } from './village.js';
import { buildPerson } from './people.js';
import { ball, extras, star, drawCritter } from './realm/models.js';
const THREE = window.THREE, PI = Math.PI, TOP = TREE.h + 0.55, RISE = 1.3, FLY = 5.2;

export function createHome(scene, M, heart) {
    const E = extras(M), bags = {}, on = (bag, g, m, o) => (bags[bag] = bags[bag] || new Bag(M[bag] || E[bag])).add(g, m, o), post = place(MAP_POST.x, groundAt(MAP_POST.x, MAP_POST.z), MAP_POST.z, 0.5), box_ = place(MAILBOX.x, groundAt(MAILBOX.x, MAILBOX.z), MAILBOX.z, -0.3);
    const put = (at, bag, g, m, o) => on(bag, g, at.clone().multiply(m), o), board = (at, text, color, m, w = 1.8) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.46, 0.1), boardMaterial(M, text, color)); b.applyMatrix4(at.clone().multiply(m)); b.castShadow = true; scene.add(b); };
    put(post, 'wood', box(0.2, 2.9, 0.2, 'y'), place(0, 1.35, 0), { color: 0x7E5638 }); put(post, 'drift', ball(0.21, 9, 6), place(0, 2.82, 0, 0, 0, 0, [1, 0.5, 1])); board(post, 'The map', 0x2F6B57, place(0.15, 2.3, 0.13, 0, 0, 0.04)); board(post, 'All realms', 0x9E2F2B, place(-0.1, 1.72, 0.13, 0, 0, -0.05), 1.6);
    // the gift post: a red letter box with a slot, a little roof, and parcels leaning on it
    put(box_, 'painted', box(0.78, 1.1, 0.62, 'y'), place(0, 0.75, 0), { color: 0xA82C2A }); put(box_, 'gold', new THREE.BoxGeometry(0.46, 0.06, 0.04), place(0, 1.06, 0.32)); put(box_, 'plain', new THREE.BoxGeometry(0.4, 0.03, 0.05), place(0, 1.06, 0.33), { color: 0x140D0A, snow: 0 }); put(box_, 'wood', box(0.9, 0.2, 0.74), place(0, 0.12, 0), { color: 0x5A3A26 }); put(box_, 'drift', ball(0.5, 14, 8), place(0, 1.3, 0, 0, 0, 0, [0.95, 0.34, 0.76])); board(box_, 'Send a gift', 0x2F6B57, place(0, 1.68, 0, 0, 0, 0.03), 1.5); put(box_, 'wood', box(0.1, 0.9, 0.1, 'y'), place(0, 1.4, -0.12), { color: 0x7E5638 });
    const parcel = (at, x, z, w, h, c, ry) => { put(at, 'cloth', box(w, h, w), place(x, h / 2, z, ry), { color: c }); for (const r of [0, PI / 2]) put(at, 'gold', new THREE.BoxGeometry(w + 0.03, h + 0.03, 0.09), place(x, h / 2, z, ry + r)); }; parcel(box_, 0.74, 0.12, 0.42, 0.36, 0x35608F, 0.4); parcel(box_, -0.72, 0.2, 0.34, 0.46, 0x2F6B57, -0.3);
    for (const b in bags) scene.add(bags[b].mesh());
    // a gift that came by link
    const gift = new THREE.Group(), gb = {}, gon = (bag, g, m, o) => (gb[bag] = gb[bag] || new Bag(M[bag] || E[bag])).add(g, m, o); gon('cloth', box(0.9, 0.7, 0.9), place(0, 0.35, 0), { color: 0xB3322E }); for (const r of [0, PI / 2]) gon('gold', new THREE.BoxGeometry(0.95, 0.75, 0.15), place(0, 0.36, 0, r)); for (const s of [-1, 1]) gon('gold', new THREE.TorusGeometry(0.17, 0.05, 8, 18), place(s * 0.17, 0.88, 0, 0, 0, s * 0.5)); for (const b in gb) gift.add(gb[b].mesh()); gift.position.set(GIFT.x, groundAt(GIFT.x, GIFT.z), GIFT.z); gift.rotation.y = 0.4; gift.visible = false; scene.add(gift);
    // the star: gold, with a burning heart and two soft halos
    const top = new THREE.Group(); top.position.set(TREE.x, TOP, TREE.z); top.visible = false; scene.add(top); const gold = patch(new THREE.MeshStandardMaterial({ color: lin(0xFFC24A), roughness: 0.24, metalness: 0.85, emissive: lin(0xFFA030), emissiveIntensity: 0.9 }), { key: 'bare' }); const body = new THREE.Mesh(star(1.15, 0.5, 0.22), gold); body.castShadow = true; const core = new THREE.Mesh(ball(0.34, 20, 14), heart); core.position.z = 0.1; top.add(body, core);
    const glare = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft(), color: new THREE.Color(1.5, 0.95, 0.42), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); glare.scale.setScalar(9); top.add(glare);
    const orb = new THREE.Mesh(ball(0.36, 24, 18), heart), halo = new THREE.Sprite(glare.material.clone()); halo.scale.setScalar(3); orb.add(halo); orb.visible = false; scene.add(orb);
    // the light that runs out over the snow
    const wave = new THREE.Mesh(new THREE.RingGeometry(0.72, 1, 72).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1, 0.45), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, opacity: 0 })); wave.position.set(TREE.x, 0.5, TREE.z); wave.visible = false; wave.frustumCulled = false; scene.add(wave);
    let folk = null, spirits = null, t = -1, from = new THREE.Vector3(), burst = false, bright = 0;
    function soft() { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 2, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.12, 'rgba(255,255,255,.55)'); g.addColorStop(0.4, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); }
    function gather() {
        if (folk) return; folk = Object.keys(GUESTS).map(id => { const p = guestOf(id), o = buildPerson(id, p.ghost ? { ...M, clay: E.ghost } : M, p); if (p.ghost) o.root.traverse(q => { q.castShadow = false; }); scene.add(o.root); return o; });
        spirits = Array.from({ length: 7 }, (_, i) => { const c = { kind: 'spirit', i, x: 0, y: 3, z: 0, yaw: 0 }, o = drawCritter(M, c); o.root.traverse(q => { q.castShadow = false; }); scene.add(o.root); return { c, o }; });
    }
    return {
        gather, gift, get star() { return bright; }, begin(x, y, z) { t = 0; burst = false; from.set(x, y, z); },
        // sim: the village, home: whether the star belongs up there. Returns 'burst' on the frame it arrives
        update(dt, time, sim, home, fx, calm) {
            let said = null; gift.visible = sim.gift; if (sim.gift) { gift.position.y = groundAt(GIFT.x, GIFT.z) + Math.max(0, Math.sin(time * 2.4)) * 0.08; if (Math.random() < dt * 3) fx.play('twinkle', GIFT.x + (Math.random() - 0.5) * 1.1, 0.5 + Math.random() * 0.7, GIFT.z + (Math.random() - 0.5) * 1.1); }
            if (home) gather(); if (t >= 0) {
                t += dt; const k = Math.max(0, Math.min(1, (t - RISE) / (FLY - RISE))), e = k * k * (3 - 2 * k), a = e * PI * 3.5, r = 3.6 * Math.sin(e * PI); orb.visible = t > 0.8 && k < 1; orb.position.set(from.x + (TREE.x - from.x) * e + Math.sin(a) * r, from.y + Math.min(1, t / RISE) * 0.7 + (TOP - from.y - 0.7) * e, from.z + (TREE.z - from.z) * e + Math.cos(a) * r); if (orb.visible && Math.random() < dt * 40) fx.play('twinkle', orb.position.x, orb.position.y, orb.position.z);
                if (k >= 1 && !burst) { burst = true; said = 'burst'; fx.play('gold', TREE.x, TOP, TREE.z, 4); } const w = Math.max(0, (t - FLY) / 5); wave.visible = burst && w < 1; wave.scale.setScalar(1 + w * 62); wave.material.opacity = (1 - w) * 0.55; if (w >= 1 && burst) { t = -1; }
            }
            const want = home && (t < 0 || burst) ? 1 : 0; bright += (want - bright) * (1 - Math.exp(-dt * (want ? 2.2 : 9))); top.visible = bright > 0.02; top.scale.setScalar(0.4 + bright * 0.6); top.rotation.y = calm ? 0 : Math.sin(time * 0.4) * 0.35; glare.material.opacity = bright * (0.8 + 0.12 * Math.sin(time * 1.7)); glare.scale.setScalar(8 + bright * 4 * (t >= 0 ? 1.7 : 1));
            if (folk) { sim.guests.forEach((g, i) => folk[i].animate(g, dt, time, sim.lumi)); const fast = sim.party > 0 ? 0.55 : 0.16; spirits.forEach(({ c, o }, i) => { const a = time * fast + i * 0.9, up = 0.5 + 0.5 * Math.sin(time * 0.13 + i * 1.7), r = 1.4 + 4.4 * (1 - up) + 0.4; c.x = TREE.x + Math.sin(a) * r; c.z = TREE.z + Math.cos(a) * r; c.y = 1.6 + up * 10.5 + Math.sin(time * 1.5 + i) * 0.3; c.yaw = a + PI / 2; o.update(time); }); }
            return said;
        },
    };
}
