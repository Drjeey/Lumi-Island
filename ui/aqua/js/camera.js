// The aquatic camera: follows Lumi above and below the water, stays out of rock and sand, and never sits half in
// the surface, where neither view looks right. It crosses the waterline quickly, when Lumi does.
import { floorAt } from './world.js';
import { waterAt } from './waves.js';
const THREE = window.THREE;

export function createCamera(camera, physics, settings) {
    const look = new THREE.Vector3(), eye = new THREE.Vector3(), from = new THREE.Vector3(), dir = new THREE.Vector3();
    let near = 7, wide = 0, film = null, gaze = null, side = 1, level = 1, roll = 0;
    const cam = {
        yaw: Math.PI, pitch: -0.16, close: false, photo: null, get film() { return !!film || !!gaze; }, get under() { return side < 0; },
        turn(dx, dy) { cam.yaw -= dx; cam.pitch = Math.max(-1.35, Math.min(1.3, cam.pitch + dy)); },
        // The way in: down from the sky, over the sea, to Lumi's back
        arrive(s, seconds) { film = { t: 0, seconds, s }; },
        // A short look at something great: point, seconds, how far away from it
        watch(p, seconds, away) { gaze = { t: 0, seconds, p, away }; },
        skip() { film = null; gaze = null; },
        snap(s) { look.set(s.x, s.y + 1.1, s.z); near = 7; },
        update(dt, s, t) {
            const under = s.mode === 'under', k = 1 - Math.exp(-dt * (under ? 7 : 9));
            from.set(s.x, s.y + (under ? 0.85 : 1.25) + (s.aboard === 'boat' ? 0.95 : s.aboard ? 1.5 : 0), s.z);
            // ahead of Lumi a little when it is moving fast
            from.x += s.vel.x * 0.07; from.z += s.vel.z * 0.07; from.y += under ? s.vel.y * 0.05 : 0;
            if (cam.photo) from.y += cam.photo.lift;
            look.lerp(from, k);
            const fast = settings.reducedMotion ? 0 : Math.min(1, Math.max(0, s.speed - 6) / 7);
            wide += (fast - wide) * (1 - Math.exp(-dt * 3));
            const reach = (camera.aspect < 1 ? 1.32 : 1) * (cam.photo ? cam.photo.dist : s.aboard ? (s.aboard === 'boat' ? 9.4 : 9) + wide * 1.5 : (under ? 5.6 : s.mode === 'surface' ? 6.4 : 7) + wide * 1.1), cp = Math.cos(cam.pitch);
            dir.set(Math.sin(cam.yaw) * cp, -Math.sin(cam.pitch), Math.cos(cam.yaw) * cp);
            eye.copy(look).addScaledVector(dir, reach);
            // rock in the way: come closer at once, ease back out slowly
            const clear = physics.clear(look, eye) * reach - 0.35;
            near = clear < near ? Math.max(s.aboard ? 4 : 1.3, clear) : near + (Math.min(reach, clear) - near) * (1 - Math.exp(-dt * 3));
            eye.copy(look).addScaledVector(dir, near);
            // a wall close behind, as in the caves: rise above Lumi, instead of looking at nothing but its back
            if (near < 3.4 && !s.aboard) { const up = (3.4 - near) * 1.15; from.copy(eye); from.y += up; eye.y += Math.max(0, physics.clear(eye, from) * up - 0.35); }
            const water = waterAt(eye.x, eye.z, t), sand = floorAt(eye.x, eye.z);
            side = under && !s.aloft ? -1 : 1;
            level += (side - level) * (1 - Math.exp(-dt * 14));
            if (s.aloft) { if (s.floor_ !== undefined) eye.y = Math.max(eye.y, s.floor_ + 0.4); } else if (under) eye.y = Math.min(eye.y, water - 0.45 * Math.max(0, -level));
            else if (sand < 0) eye.y = Math.max(eye.y, water + 0.5 * Math.max(0, level));
            eye.y = Math.max(eye.y, sand + 0.45);
            if (s.inside) { eye.copy(s.inside); look.copy(eye).sub(dir); }
            if (film) {
                const u = Math.min(1, (film.t += dt) / film.seconds), e = u * u * (3 - 2 * u), a = cam.yaw + (1 - e) * 2.1, d = 7 + (1 - e) ** 1.5 * 42, h = 1.4 + (1 - e) ** 1.4 * 17;
                eye.set(look.x + Math.sin(a) * d, look.y + h * (1 - e) + (eye.y - look.y) * e, look.z + Math.cos(a) * d);
                if (u >= 1) film = null;
            }
            if (gaze) { const u = Math.min(1, (gaze.t += dt) / gaze.seconds), e = Math.min(1, u * 5, (1 - u) * 5), k = e * e * (3 - 2 * e), a = cam.yaw + u * 0.5; from.set(gaze.p.x + Math.sin(a) * gaze.away, gaze.p.y + 3 - u * 2, gaze.p.z + Math.cos(a) * gaze.away); from.y = Math.max(from.y, floorAt(from.x, from.z) + 1.5); eye.lerp(from, k); dir.copy(look); look.lerp(from.set(gaze.p.x, gaze.p.y, gaze.p.z), k); if (u >= 1) gaze = null; }
            { const d = eye.distanceTo(look); cam.close = !s.aboard && !film && d < (cam.close ? 2.2 : 1.85); }  // no room at all: look out from where Lumi is
            camera.position.copy(eye);
            camera.lookAt(look); if (s.inside) look.copy(from); if (gaze) look.copy(dir);
            roll += ((under && !settings.reducedMotion ? s.roll * -0.1 : 0) - roll) * (1 - Math.exp(-dt * 4));
            camera.rotateZ(roll);
            const tall = camera.aspect < 1 ? Math.min(20, (1 - camera.aspect) * 34) : 0, fov = 50 + tall + wide * 8;  // a phone held upright sees more above and below
            if (Math.abs(camera.fov - fov) > 0.05) { camera.fov = fov; camera.updateProjectionMatrix(); }
            return waterAt(eye.x, eye.z, t);
        },
    };
    return cam;
}
