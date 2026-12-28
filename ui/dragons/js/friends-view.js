// The dragons you wake: each sleeps under something in its own land, and lives in the Sanctuary after you next go home.
import { heightAt, RIME, FERN, VOLT, DEN_ICE, DEN_LEAF, DEN_STORM } from './world.js';
import { buildDragon } from './dragon.js';
import { SPECIES } from './species.js';

const THREE = window.THREE, PI = Math.PI;
const mat = (color, roughness, more) => new THREE.MeshStandardMaterial({ color, roughness, ...more });

export function buildFriendsView(scene, fx) {
    const friends = [
        { species: 'frostscale', wild: RIME, den: DEN_ICE, land: 'frostfang', woke: 'rime', home: 'rimeHome', count: 'greetings', facing: 0.9,
          floor: mat(0x8FD0EC, 0.1, { metalness: 0.35 }), cover: mat(0xBFE8FF, 0.08, { transparent: true, opacity: 0.3, depthWrite: false, emissive: 0x1A4A6A }) },
        { species: 'verdant', wild: FERN, den: DEN_LEAF, land: 'wildlands', woke: 'fern', home: 'fernHome', count: 'fernGreetings', facing: -0.9,
          floor: mat(0x3E6A2E, 0.95), cover: mat(0x4A7A30, 0.9, { transparent: true, opacity: 0.45, depthWrite: false, flatShading: true }) },
        { species: 'storm', wild: VOLT, den: DEN_STORM, land: 'stormreach', woke: 'volt', home: 'voltHome', count: 'voltGreetings', facing: -1.6,
          floor: mat(0x6A5A8A, 0.6), cover: mat(0xB48CFF, 0.2, { transparent: true, opacity: 0.4, wireframe: true, emissive: 0x6A40C0 }) },
    ].map(f => {
        const floor = new THREE.Mesh(new THREE.CircleGeometry(f.den.r + 0.8, 24), f.floor); floor.rotation.x = -PI / 2; floor.receiveShadow = true; floor.visible = false; scene.add(floor);
        return { ...f, bed: floor, dragon: null, shell: null, act: 'sleep', t: 0, greeted: null };
    });
    const look = new THREE.Vector3(), mouth = new THREE.Vector3(), out = new THREE.Vector3();

    // a slow breath that shows: frost from Rime, pollen from Fern
    function breathe(f, dt, calm) {
        if (calm || (f.wait = (f.wait ?? 2) - dt) > 0) return;
        f.wait = f.act === 'sleep' ? 3.4 : 2.2;
        f.dragon.root.updateMatrixWorld(true); f.dragon.mouth.getWorldPosition(mouth);
        out.set(Math.sin(f.dragon.root.rotation.y), 0, Math.cos(f.dragon.root.rotation.y));
        fx.play({ verdant: 'pollen', storm: 'sparks' }[f.species] || 'frost', mouth, out);
    }
    function draw(f, dt, time, sim, save, calm) {
        const moved = save[f.home], here = sim.region === (moved ? 'sanctuary' : f.land), at = moved ? f.den : f.wild;
        // the bed is where it sleeps in the wild, and what waits for it at home
        const bedAt = sim.region === 'sanctuary' ? f.den : f.wild;
        f.bed.visible = sim.region === f.land || (sim.region === 'sanctuary' && moved);
        if (f.bed.visible) f.bed.position.set(bedAt.x, heightAt(bedAt.x, bedAt.z) + 0.08, bedAt.z);
        if (!here) { if (f.dragon) f.dragon.root.visible = false; if (f.shell) f.shell.visible = false; return; }
        const y = heightAt(at.x, at.z);
        if (!f.dragon) {  // built the first time it is needed
            f.dragon = buildDragon(SPECIES[f.species]); scene.add(f.dragon.root);
            f.shell = new THREE.Mesh(new THREE.IcosahedronGeometry(3.4, f.species === 'verdant' ? 1 : 0), f.cover); scene.add(f.shell);
        }
        f.dragon.root.visible = true; f.dragon.root.position.set(at.x, y, at.z); f.dragon.root.rotation.y = moved ? f.facing : 0;
        f.shell.visible = !save[f.woke]; f.shell.position.set(at.x, y + 1.6, at.z); f.shell.scale.set(1, 0.8, 1.3);
        const near = Math.hypot(sim.lumi.x - at.x, sim.lumi.z - at.z) < 14;
        if (f.greeted === null) f.greeted = save[f.count];
        f.t += dt;
        const next = !save[f.woke] ? 'sleep' : save[f.count] !== f.greeted ? 'pet' : null;
        if (next) { if (f.act !== next || next === 'pet') { f.act = next; f.t = 0; } f.greeted = save[f.count]; }
        else if (f.act === 'sleep') { f.act = 'greet'; f.t = 0; }
        else if (f.t > (f.act === 'pet' || f.act === 'greet' ? 3 : 6)) { f.act = ['sit', 'look', 'sniff', 'swish', 'sit', 'stretch', 'scratch'][(Math.floor(time / 6) + (moved ? f.den.x > 0 : 0)) % 7]; f.t = 0; }
        f.dragon.animate({ act: f.act, t: f.t, mood: !save[f.woke] ? 'sleepy' : 'calm', speed: 0, turn: 0, look: save[f.woke] && near ? look.set(sim.lumi.x, sim.lumi.y + 1, sim.lumi.z) : null, calm }, dt, time);
        breathe(f, dt, calm);
    }
    return { update(time, dt, sim, save, calm) { for (const f of friends) draw(f, dt, time, sim, save, calm); } };
}
