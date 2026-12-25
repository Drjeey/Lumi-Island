// The sleigh on Jolt: a real body on two runners over the same snow the picture shows, with tree trunks, walls and
// posts it can bump into. Jolt does the falling, sliding, landing and bumping; the pull, the steering and how the
// runners hold the snow are added here. No drawing, and loaded only when somebody is about to ride.
import { loadJolt } from '../../battle/js/physics.js';
import { groundAt, onIce, solids, streetAt, within, RADIUS, RIDE, PINES } from './world.js';
import { packedAt, HALF } from './run.js';

export const TICK = 1 / 60, TOWN = 8, SEAT = 0.42;      // TOWN: as fast as it goes between the houses
const STILL = 0, MOVING = 1, GRAVITY = 14, FOOT = 0.3;  // FOOT: from the middle of the body down to the runners
const N = 168, CELL = 0.75, EDGE = -62;                 // the same squares as the drawn ground
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export async function createSleigh(walkers = 0) {
    const J = await loadJolt(), settings = new J.JoltSettings();
    settings.mMaxBodies = 512; settings.mMaxBodyPairs = 1024; settings.mMaxContactConstraints = 512;
    const pairs = new J.ObjectLayerPairFilterTable(2); pairs.EnableCollision(STILL, MOVING); pairs.EnableCollision(MOVING, MOVING);
    const layers = new J.BroadPhaseLayerInterfaceTable(2, 2); layers.MapObjectToBroadPhaseLayer(STILL, new J.BroadPhaseLayer(0)); layers.MapObjectToBroadPhaseLayer(MOVING, new J.BroadPhaseLayer(1));
    settings.mObjectLayerPairFilter = pairs; settings.mBroadPhaseLayerInterface = layers; settings.mObjectVsBroadPhaseLayerFilter = new J.ObjectVsBroadPhaseLayerFilterTable(layers, 2, pairs, 2);
    const jolt = new J.JoltInterface(settings); J.destroy(settings);
    const system = jolt.GetPhysicsSystem(), bodies = system.GetBodyInterface();
    const vec = new J.Vec3(0, 0, 0), rvec = new J.RVec3(0, 0, 0), quat = new J.Quat(0, 0, 0, 1);
    const v3 = (x, y, z) => { vec.Set(x, y, z); return vec; }, r3 = (x, y, z) => { rvec.Set(x, y, z); return rvec; }, turn = yaw => { quat.Set(0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)); return quat; };
    system.SetGravity(v3(0, -GRAVITY, 0));
    const made = s => { const r = s.Create(); if (r.HasError()) throw new Error(r.GetError().c_str()); return r.Get(); };
    function add(shape, x, y, z, yaw, motion, tune) {
        const s = new J.BodyCreationSettings(shape, r3(x, y, z), turn(yaw), motion, motion === J.EMotionType_Static ? STILL : MOVING); s.mFriction = 0; s.mRestitution = 0; if (tune) tune(s);
        const b = bodies.CreateBody(s); J.destroy(s); bodies.AddBody(b.GetID(), J.EActivation_Activate); return b;
    }

    // --- what stays put ---
    const land = new J.HeightFieldShapeSettings(); land.mOffset = v3(EDGE, 0, EDGE); land.mScale = v3(CELL, 1, CELL); land.mSampleCount = N; land.mHeightSamples.reserve(N * N);
    // a few rows at a time, so the picture keeps moving meanwhile
    for (let j = 0; j < N; j++) { for (let i = 0; i < N; i++) land.mHeightSamples.push_back(groundAt(EDGE + i * CELL, EDGE + j * CELL)); if (j % 6 === 5) await new Promise(go => setTimeout(go)); }
    add(made(land), 0, 0, 0, 0, J.EMotionType_Static); J.destroy(land);
    const post = (r, h) => new J.CylinderShape(h / 2, r, 0.04, null);
    for (const s of solids.round) { const tall = PINES.includes(s) ? 5 : 2.4; add(post(s.r, tall), s.x, groundAt(s.x, s.z) + tall / 2 - 0.5, s.z, 0, J.EMotionType_Static); }
    for (const b of solids.boxes) add(new J.BoxShape(v3(b.hx, b.h / 2, b.hz), 0.04, null), b.x, groundAt(b.x, b.z) + b.h / 2 - 0.4, b.z, b.turn, J.EMotionType_Static);
    // people: soft posts that go where they walk
    const folk = Array.from({ length: walkers }, () => add(post(0.45, 1.8), 0, -20, 0, 0, J.EMotionType_Kinematic));

    // --- the sleigh: two runners with round ends, and the box Lumi sits in ---
    const all = new J.StaticCompoundShapeSettings(), lie = new J.Quat(Math.SQRT1_2, 0, 0, Math.SQRT1_2), none = new J.Quat(0, 0, 0, 1);
    for (const side of [-1, 1]) all.AddShape(v3(side * 0.62, -FOOT + 0.14, 0), lie, new J.CapsuleShapeSettings(0.95, 0.14), 0);
    all.AddShape(v3(0, 0.2, -0.05), none, new J.BoxShapeSettings(v3(0.82, 0.3, 1.25), 0.05), 0);
    const body = add(made(all), RIDE.x, groundAt(RIDE.x, RIDE.z) + FOOT, RIDE.z, RIDE.yaw, J.EMotionType_Dynamic, s => {
        s.mOverrideMassProperties = J.EOverrideMassProperties_CalculateInertia; s.mMassPropertiesOverride.mMass = 120; s.mLinearDamping = 0; s.mAngularDamping = 0.4;
        s.mAllowSleeping = false; s.mMotionQuality = J.EMotionQuality_LinearCast; s.mEnhancedInternalEdgeRemoval = true;
    }), id = body.GetID();
    J.destroy(all); J.destroy(lie); J.destroy(none);
    system.OptimizeBroadPhase();

    const me = { x: 0, y: 0, z: 0, q: [0, 0, 0, 1], yaw: 0, speed: 0, slip: 0, steer: 0, ground: true, air: 0, lost: 0, on: 'packed' };
    const normal = (x, z, e = 0.6) => { const nx = groundAt(x - e, z) - groundAt(x + e, z), nz = groundAt(x, z - e) - groundAt(x, z + e), l = Math.hypot(nx, 2 * e, nz); return [nx / l, 2 * e / l, nz / l]; };
    function read() {
        const p = body.GetPosition(), q = body.GetRotation(); me.x = p.GetX(); me.y = p.GetY() - FOOT; me.z = p.GetZ(); me.q[0] = q.GetX(); me.q[1] = q.GetY(); me.q[2] = q.GetZ(); me.q[3] = q.GetW();
        me.yaw = Math.atan2(2 * (me.q[0] * me.q[2] + me.q[3] * me.q[1]), 1 - 2 * (me.q[0] ** 2 + me.q[1] ** 2));
    }
    // Stands it somewhere, level with the snow there and not moving
    function put(x, z, yaw) {
        bodies.SetPositionAndRotation(id, r3(x, groundAt(x, z) + FOOT + 0.05, z), turn(yaw), J.EActivation_Activate); bodies.SetLinearAndAngularVelocity(id, v3(0, 0, 0), new J.Vec3(0, 0, 0));
        me.steer = me.slip = me.speed = me.air = me.lost = 0; read();
    }
    put(RIDE.x, RIDE.z, RIDE.yaw);
    const spin = new J.Vec3(0, 0, 0);

    // go: -1 brake or back up, 1 pull. side: 1 is right. drift: the runners let go
    function step({ go = 0, side = 0, drift = false }, people = []) {
        const out = [], v0 = body.GetLinearVelocity(); let vx = v0.GetX(), vy = v0.GetY(), vz = v0.GetZ(); read();
        const [qx, qy, qz, qw] = me.q, fx = 2 * (qx * qz + qw * qy), fy = 2 * (qy * qz - qw * qx), fz = 1 - 2 * (qx * qx + qy * qy), ux = 2 * (qx * qy - qw * qz), uy = 1 - 2 * (qx * qx + qz * qz), uz = 2 * (qy * qz + qw * qx);
        const lx = uy * fz - uz * fy, ly = uz * fx - ux * fz, lz = ux * fy - uy * fx;       // its own left
        const floor = groundAt(me.x, me.z), was = me.ground; me.ground = me.y < floor + 0.3;
        me.steer += (clamp(side, -1, 1) - me.steer) * Math.min(1, TICK * (me.ground ? 7 : 3));
        let ahead = vx * fx + vy * fy + vz * fz, slide = vx * lx + vy * ly + vz * lz;
        const [nx, ny, nz] = me.ground ? normal(me.x, me.z) : [0, 1, 0];
        if (me.ground) {
            if (!was && me.air > 0.25) out.push({ type: 'touchdown', air: me.air }); me.air = 0;
            const ice = onIce(me.x, me.z), packed = Math.max(packedAt(me.x, me.z), streetAt(me.x, me.z)), town = Math.hypot(me.x, me.z) < RADIUS - 5;
            me.on = ice ? 'ice' : packed > 0.4 ? 'packed' : 'deep';
            // how fast it pulls, how much the snow holds it back, and how firmly the runners hold their line
            const top = me.on === 'deep' ? 7 : 11, hold = me.on === 'ice' ? 0.02 : me.on === 'packed' ? 0.06 : 0.42; let a = -hold * ahead;
            if (go > 0) a += ahead < 0 ? 10 : 6.5 * go * Math.max(0, 1 - ahead / top); else if (go < 0) a += ahead > 0.4 ? 10 * go * (ice ? 0.35 : 1) : 4 * go * Math.max(0, 1 + ahead / 2.6); else a -= Math.sign(ahead) * Math.min(Math.abs(ahead) / TICK, 0.5);
            if (town && ahead > TOWN) a -= (ahead - TOWN) * 2.4;
            const grip = ice ? 0.5 : drift ? 1.3 : 7.5 - 3 * Math.abs(me.steer) * clamp((ahead - 9) / 6, 0, 1), lost = slide * Math.min(1, grip * TICK);
            const da = a * TICK + Math.abs(lost) * 0.35 * (ahead > 1 ? 1 : 0);       // a held corner keeps some of its speed
            vx += fx * da - lx * lost; vy += fy * da - ly * lost; vz += fz * da - lz * lost;
            // snow gives: a small bounce is swallowed instead of thrown back
            const up = vx * nx + vy * ny + vz * nz; if (up > 0 && up < 2) { const k = up * 0.5; vx -= nx * k; vy -= ny * k; vz -= nz * k; }
            if (up < 1.6 && me.y > floor + 0.06) vy -= 16 * TICK;          // held down over small crests, let go at a real ramp
        } else me.air += TICK;
        // turning, and staying level with the snow (or upright in the air), as one spin
        // (pulling at a standstill it still swings round slowly, so a snow bank never traps it)
        const s = go > 0 && ahead > -0.5 ? Math.max(0.4, clamp(ahead / 4, -1, 1)) : clamp(ahead / 4, -1, 1), rate = -me.steer * s * (drift ? 2.1 : 1.55) * (me.ground ? 1 : 0.35), k = me.ground ? 11 : 2.5;
        spin.Set(nx * rate + (uy * nz - uz * ny) * k, ny * rate + (uz * nx - ux * nz) * k, nz * rate + (ux * ny - uy * nx) * k);
        // beyond the village and the run: turned back gently
        const w = within({ x: me.x, z: me.z }, HALF + 1.3), ox = w.x - me.x, oz = w.z - me.z, o = Math.hypot(ox, oz);
        if (o > 0.01) { const toward = (vx * ox + vz * oz) / o, want = Math.min(5, o * 5); if (toward < want) { const f = (want - toward) * 0.25 / o; vx += ox * f; vz += oz * f; } }
        bodies.SetLinearAndAngularVelocity(id, v3(vx, vy, vz), spin);
        folk.forEach((b, i) => {
            const p = people[i], at = b.GetPosition(); if (!p) return; const far = Math.hypot(at.GetX() - p.x, at.GetZ() - p.z) > 1; r3(p.x, groundAt(p.x, p.z) + 0.8, p.z);
            if (far) { bodies.SetPosition(b.GetID(), rvec, J.EActivation_Activate); bodies.SetLinearVelocity(b.GetID(), v3(0, 0, 0)); } else bodies.MoveKinematic(b.GetID(), rvec, turn(0), TICK);
        });
        jolt.Step(TICK, 1);
        read(); const v = body.GetLinearVelocity(), ax = v.GetX(), az = v.GetZ(), hit = Math.hypot(vx - ax, vz - az);
        if (hit > 1.6) out.push({ type: 'bump', x: me.x + fx, z: me.z + fz, hard: hit });
        me.speed = ax * fx + v.GetY() * fy + az * fz; me.slip = ax * lx + v.GetY() * ly + az * lz;
        // never stuck: on its side, under the snow or far away, it is simply set right again
        me.lost = uy < 0.35 || me.y < groundAt(me.x, me.z) - 0.8 || !Number.isFinite(me.x) || o > 6 ? me.lost + TICK : 0;
        if (me.lost > 0.6) { const p = Number.isFinite(me.x) ? within({ x: me.x, z: me.z }) : RIDE; put(p.x, p.z, Number.isFinite(me.yaw) ? me.yaw : 0); out.push({ type: 'righted' }); }
        return out;
    }
    return { me, put, step };
}
