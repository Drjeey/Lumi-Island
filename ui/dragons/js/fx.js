// Small particle bursts: hearts, sparks, flame, dust and fireflies. One pool of sprites, built in code.
const THREE = window.THREE;
function picture(draw) { const c = document.createElement('canvas'); c.width = c.height = 64; draw(c.getContext('2d')); return new THREE.CanvasTexture(c); }
const soft = picture(x => { const g = x.createRadialGradient(32, 32, 2, 32, 32, 30); g.addColorStop(0, '#fff'); g.addColorStop(0.4, 'rgba(255,255,255,.7)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
const heart = picture(x => { x.fillStyle = '#fff'; x.beginPath(); x.moveTo(32, 56); x.bezierCurveTo(-8, 30, 12, 0, 32, 20); x.bezierCurveTo(52, 0, 72, 30, 32, 56); x.fill(); });

export function createFx(scene) {
    const pool = Array.from({ length: 160 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, transparent: true, depthWrite: false })); s.visible = false; scene.add(s); return { s, v: new THREE.Vector3(), life: 0, max: 1, size: 1, grow: 0, gravity: 0 }; });
    let next = 0;
    function one(at, { color, v, life, size, grow = 0, gravity = 0, map = soft, add = false }) {
        const q = pool[next++ % pool.length];
        q.s.material.map = map; q.s.material.color.setHex(color); q.s.material.blending = add ? THREE.AdditiveBlending : THREE.NormalBlending;
        q.s.position.copy(at); q.v.copy(v); q.life = q.max = life; q.size = size; q.grow = grow; q.gravity = gravity; q.s.visible = true;
    }
    const v = new THREE.Vector3(), p = new THREE.Vector3(), r = k => (Math.random() - 0.5) * k;
    return {
        play(kind, at, dir) {
            const many = (n, fn) => { for (let i = 0; i < n; i++) fn(i); };
            if (kind === 'hearts') many(7, () => one(p.copy(at).add(v.set(r(1.2), r(0.6), r(1.2))), { map: heart, color: 0xFF6F98, v: v.set(r(0.5), 0.8 + Math.random() * 0.6, r(0.5)), life: 1.6, size: 0.34 }));
            if (kind === 'sparks') many(18, () => one(at, { color: 0xFFE6A0, add: true, v: v.set(r(4), Math.random() * 3, r(4)), life: 0.9, size: 0.22, gravity: 5 }));
            if (kind === 'dust') many(8, () => one(at, { color: 0xD9C3A0, v: v.set(r(2.4), Math.random() * 0.7, r(2.4)), life: 0.6, size: 0.4, grow: 1.2 }));
            if (kind === 'flame') many(3, () => one(at, { color: [0xFFE27A, 0xFF9A3C, 0xFF5A2E][Math.floor(Math.random() * 3)], add: true, v: v.copy(dir).multiplyScalar(4 + Math.random() * 2).add(p.set(r(1.3), r(1.1), r(1.3))), life: 0.5, size: 0.28, grow: 1.7 }));
            if (kind === 'ember') one(at, { color: 0xFFB04D, add: true, v: v.set(r(0.3), 0.5 + Math.random() * 0.4, r(0.3)), life: 1.2, size: 0.13 });
            if (kind === 'smoke') one(at, { color: 0x8A807A, v: v.set(r(0.25), 0.45 + Math.random() * 0.3, r(0.25)), life: 1.6, size: 0.16, grow: 2.6 });
            if (kind === 'frost') many(3, () => one(at, { color: 0xD8F4FF, add: true, v: v.copy(dir).multiplyScalar(0.9 + Math.random() * 0.6).add(p.set(r(0.4), r(0.3), r(0.4))), life: 1.1, size: 0.14, grow: 2.2, gravity: 0.25 }));
            if (kind === 'pollen') many(3, () => one(at, { color: [0xE8FF9A, 0xFFE08A, 0xC8F0A0][Math.floor(Math.random() * 3)], add: true, v: v.copy(dir).multiplyScalar(0.7).add(p.set(r(0.7), r(0.5) + 0.2, r(0.7))), life: 2, size: 0.09 }));
            if (kind === 'firefly') one(at, { color: 0xFFF2A8, add: true, v: v.set(r(0.5), r(0.3), r(0.5)), life: 3, size: 0.17 });
        },
        update(dt) {
            for (const q of pool) {
                if (!q.s.visible) continue;
                if ((q.life -= dt) <= 0) { q.s.visible = false; continue; }
                q.v.y -= q.gravity * dt; q.s.position.addScaledVector(q.v, dt);
                const age = 1 - q.life / q.max;
                q.s.material.opacity = Math.min(1, age * 8, q.life / q.max * 2);
                q.s.scale.setScalar(q.size * (1 + q.grow * age));
            }
        },
    };
}
