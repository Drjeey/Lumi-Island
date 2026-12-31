// The camera director: frames both fighters, keeps out of walls, shakes on big hits, and takes a hero shot for ultimates.
const THREE = window.THREE;

export function createDirector(camera, settings) {
    const look = new THREE.Vector3(0, 1.2, 0), eye = new THREE.Vector3(0, 9, 17);
    let yaw = 0, shake = 0, cine = null, orbit = 0, side = 0.62;
    const want = new THREE.Vector3(), target = new THREE.Vector3();
    const turn = (to, k) => { yaw += Math.atan2(Math.sin(to - yaw), Math.cos(to - yaw)) * k; };

    return {
        get yaw() { return yaw; },
        get cinematic() { return !!cine; },
        // Two players share the screen: seen straight from the side, nobody nearer
        fair(on) { side = on ? Math.PI / 2 : 0.62; },
        // True when a body would fill the close-up: it stands between the camera and the one being filmed
        blocks(pos) {
            if (!cine || cine.both || cine.fighter.pos === pos) return false;
            const a = camera.position, b = cine.fighter.pos, dx = b.x - a.x, dz = b.z - a.z;
            const t = Math.max(0, Math.min(1, ((pos.x - a.x) * dx + (pos.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
            return t < 0.95 && Math.hypot(a.x + dx * t - pos.x, a.z + dz * t - pos.z) < 1.8;
        },
        rotate(amount) { yaw += amount; orbit = 2.5; },
        kick(amount) { shake = Math.min(0.5, shake + amount * settings.shake); },
        // shots: a shot list other than the fighter's own. both: the shot is of the pair, so neither is hidden
        hero(fighter, seconds = 1.5, shots, both) { if (settings.cinematics && !settings.reducedMotion) cine = { fighter, t: 0, seconds, shots, both }; },
        skip() { cine = null; },
        update(dt, fighters, locked, physics, aspect, winner) {
            const [me, foe] = fighters, k = 1 - Math.pow(0.002, dt);
            shake *= Math.pow(0.003, dt);
            orbit -= dt;
            if (cine) {  // each fighter's own shot list: gather, close on the eyes, pull wide
                const f = cine.fighter, u = Math.min(1, (cine.t += dt) / cine.seconds), shots = cine.shots || f.def.cine;
                let i = 0;
                while (i < shots.length - 2 && u > shots[i + 1][0]) i++;
                const [from, to] = [shots[i], shots[i + 1]];
                let k2 = (u - from[0]) / (to[0] - from[0]);
                k2 = k2 * k2 * (3 - 2 * k2);
                const mix = n => from[n] + (to[n] - from[n]) * k2;
                // A shot of the pair stands further back, so two bodies never fill the screen
                const a = f.face + mix(1), d = mix(2) * (cine.both ? 1.35 : 1) * Math.max(1, 1.2 / aspect) * (f.def.body.radius / 0.55) ** 0.7;
                camera.position.set(f.pos.x + Math.sin(a) * d, Math.max(f.pos.y + 0.15, f.pos.y + 0.75 + mix(3)), f.pos.z + Math.cos(a) * d);
                // Never behind a platform or pillar: come in as far as whatever is in the way
                const middle = target.set(f.pos.x, f.pos.y + 1, f.pos.z), wall = physics.cast(middle, camera.position);
                if (wall !== null && wall > 0.2) camera.position.lerpVectors(middle, want.copy(camera.position), wall - 0.08);
                camera.lookAt(f.pos.x, f.pos.y + (from.length > 4 ? mix(4) : 1.05), f.pos.z);  // a shot may look higher
                if (u >= 1) cine = null;
                return;
            }
            const won = winner !== null ? fighters[winner] : null;
            const dx = foe.pos.x - me.pos.x, dz = foe.pos.z - me.pos.z, apart = Math.hypot(dx, dz);
            if (won) { target.set(won.pos.x, won.pos.y + 1, won.pos.z); turn(won.face + (settings.reducedMotion ? 0 : Math.sin(performance.now() / 2600) * 0.5), k * 0.6); }
            else {
                target.set((me.pos.x + foe.pos.x) / 2, Math.max(-2, (me.pos.y + foe.pos.y) / 2) + 1 + Math.min(0.5, Math.abs(foe.pos.y - me.pos.y) * 0.18), (me.pos.z + foe.pos.z) / 2);
                // Locked on: ease round to see the two side by side, your fighter a little nearer
                if (locked && orbit <= 0 && apart > 1.5) {
                    const behind = Math.atan2(-dx, -dz);
                    const sides = [behind + side, behind - side];
                    const gap = a => Math.abs(Math.atan2(Math.sin(a - yaw), Math.cos(a - yaw)));
                    turn(gap(sides[0]) < gap(sides[1]) ? sides[0] : sides[1], k * 0.22);
                }
            }
            // Where something huge fills one side, the camera keeps to the other
            const court = physics.arena;
            if (court.yawLimit) yaw = Math.max(-court.yawLimit, Math.min(court.yawLimit, Math.atan2(Math.sin(yaw), Math.cos(yaw))));
            const narrow = Math.max(1, 1.5 / aspect);
            // A big body needs the camera further off
            const big = 1 + Math.max(0, me.def.body.radius + foe.def.body.radius - 1.1) * 0.25;
            // Height counts as distance too, so a fighter in the air stays in the picture
            const spread = Math.hypot(apart, (foe.pos.y - me.pos.y) * 2.3);
            const far = won ? 6 * big : Math.min(34, Math.max(court.stand || 0, (8.5 + spread * 0.8) * narrow * big));
            const high = won ? 1.8 : 3.4 + apart * 0.22;
            look.lerp(target, k);
            want.set(look.x + Math.sin(yaw) * far, look.y + high, look.z + Math.cos(yaw) * far);
            const hit = physics.cast(look, want);
            if (hit !== null && hit > 0.25) want.lerpVectors(look, want, hit - 0.06);
            eye.lerp(want, k);
            camera.position.copy(eye);
            if (shake > 0.002 && !settings.reducedMotion) { camera.position.x += (Math.random() - 0.5) * shake; camera.position.y += (Math.random() - 0.5) * shake; }
            camera.lookAt(look);
        },
        reset() { yaw = 0; shake = 0; cine = null; look.set(0, 1.2, 0); eye.set(0, 9, 17); },
    };
}
