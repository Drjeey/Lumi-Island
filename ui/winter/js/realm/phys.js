// The physics every region beyond the village shares. Jolt does all of it: Lumi is a Jolt character that climbs, stands
// on things and shoves them; crates, cones, gifts and snowballs are Jolt bodies; bridges are planks on Jolt joints.
// No drawing here. Metres, seconds, 60 steps a second.
import { loadJolt } from '../../../battle/js/physics.js';

export const TICK = 1 / 60, GRAVITY = 16, TALL = 0.86;       // TALL: from Lumi's feet to the middle of its body
const STILL = 0, MOVING = 1, WIDE = 0.6;
const N = 168, CELL = 0.75, EDGE = -62.625;

export async function createPhys({ heightAt, land = true }) {
    const J = await loadJolt(), settings = new J.JoltSettings();
    settings.mMaxBodies = 1400; settings.mMaxBodyPairs = 4096; settings.mMaxContactConstraints = 2048;
    const pairs = new J.ObjectLayerPairFilterTable(2); pairs.EnableCollision(STILL, MOVING); pairs.EnableCollision(MOVING, MOVING);
    const layers = new J.BroadPhaseLayerInterfaceTable(2, 2); layers.MapObjectToBroadPhaseLayer(STILL, new J.BroadPhaseLayer(0)); layers.MapObjectToBroadPhaseLayer(MOVING, new J.BroadPhaseLayer(1));
    settings.mObjectLayerPairFilter = pairs; settings.mBroadPhaseLayerInterface = layers; settings.mObjectVsBroadPhaseLayerFilter = new J.ObjectVsBroadPhaseLayerFilterTable(layers, 2, pairs, 2);
    const jolt = new J.JoltInterface(settings); J.destroy(settings);
    const system = jolt.GetPhysicsSystem(), bodies = system.GetBodyInterface();
    const vec = new J.Vec3(0, 0, 0), vec2 = new J.Vec3(0, 0, 0), rvec = new J.RVec3(0, 0, 0), quat = new J.Quat(0, 0, 0, 1);
    const v3 = (x, y, z) => { vec.Set(x, y, z); return vec; }, r3 = (x, y, z) => { rvec.Set(x, y, z); return rvec; };
    const q4 = q => { quat.Set(q[0], q[1], q[2], q[3]); return quat; };
    system.SetGravity(v3(0, -GRAVITY, 0));
    const made = s => { const r = s.Create(); if (r.HasError()) throw new Error(r.GetError().c_str()); return r.Get(); };

    const list = new Set();
    function wrap(b, o) {
        const id = b.GetID(), h = { b, id, o, p: [0, 0, 0], q: [0, 0, 0, 1], v: [0, 0, 0], still: o.motion === 'still', gone: false,
            read() { const p = b.GetPosition(), q = b.GetRotation(); h.p[0] = p.GetX(); h.p[1] = p.GetY(); h.p[2] = p.GetZ(); h.q[0] = q.GetX(); h.q[1] = q.GetY(); h.q[2] = q.GetZ(); h.q[3] = q.GetW(); const v = b.GetLinearVelocity(); h.v[0] = v.GetX(); h.v[1] = v.GetY(); h.v[2] = v.GetZ(); return h; },
            put(x, y, z, q = [0, 0, 0, 1]) { bodies.SetPositionAndRotation(id, r3(x, y, z), q4(q), J.EActivation_Activate); if (o.motion === 'free') { vec2.Set(0, 0, 0); bodies.SetLinearAndAngularVelocity(id, v3(0, 0, 0), vec2); } return h.read(); },
            fling(x, y, z) { bodies.SetLinearVelocity(id, v3(x, y, z)); }, spin(x, y, z) { bodies.SetAngularVelocity(id, v3(x, y, z)); }, push(x, y, z) { bodies.AddImpulse(id, v3(x, y, z)); },
            move(x, y, z, q = h.q) { bodies.MoveKinematic(id, r3(x, y, z), q4(q), TICK); },
            // heavy: turned to stone and back, for things that hang or have been set in place
            free(on) { bodies.SetMotionType(id, on ? J.EMotionType_Dynamic : J.EMotionType_Static, J.EActivation_Activate); h.held = !on; },
            remove() { if (h.gone) return; h.gone = true; list.delete(h); bodies.RemoveBody(id); bodies.DestroyBody(id); },
        };
        if (!h.still) list.add(h);
        return h.read();
    }
    function shapeOf(o) {
        if (o.shape === 'ball') return new J.SphereShape(o.r, null);
        if (o.shape === 'post') return new J.CylinderShape(o.h / 2, o.r, Math.min(0.04, o.h / 8), null);
        if (o.shape === 'pill') return new J.CapsuleShape(Math.max(0.01, o.h / 2 - o.r), o.r, null);
        return new J.BoxShape(v3(o.w / 2, o.h / 2, o.d / 2), Math.min(0.04, o.w / 8, o.h / 8, o.d / 8), null);
    }
    // o: shape 'box' (w h d), 'ball' (r), 'post' (r h), 'pill' (r h); motion 'still' | 'free' | 'moved'; mass, rub, bounce, damp
    function add(o) {
        const motion = { still: J.EMotionType_Static, free: J.EMotionType_Dynamic, moved: J.EMotionType_Kinematic }[o.motion || 'still'];
        const q = o.q || (o.yaw ? [0, Math.sin(o.yaw / 2), 0, Math.cos(o.yaw / 2)] : [0, 0, 0, 1]);
        const s = new J.BodyCreationSettings(shapeOf(o), r3(o.x, o.y, o.z), q4(q), motion, motion === J.EMotionType_Static ? STILL : MOVING);
        s.mFriction = o.rub === undefined ? 0.6 : o.rub; s.mRestitution = o.bounce || 0;
        if (o.motion === 'free') { s.mOverrideMassProperties = J.EOverrideMassProperties_CalculateInertia; s.mMassPropertiesOverride.mMass = o.mass || 8; s.mLinearDamping = o.damp === undefined ? 0.1 : o.damp; s.mAngularDamping = o.damp === undefined ? 0.35 : o.damp + 0.2; s.mAllowDynamicOrKinematic = true; if (o.fast) s.mMotionQuality = J.EMotionQuality_LinearCast; }
        const b = bodies.CreateBody(s); J.destroy(s); bodies.AddBody(b.GetID(), J.EActivation_Activate);
        return wrap(b, { motion: 'still', ...o });
    }
    // a pin between two bodies at one point: rope bridges, swings, hanging bells
    function pin(a, b, x, y, z) { const s = new J.PointConstraintSettings(); s.mPoint1 = r3(x, y, z); s.mPoint2 = r3(x, y, z); const c = s.Create(a.b, b.b); system.AddConstraint(c); J.destroy(s); return c; }

    if (land) {
        const g = new J.HeightFieldShapeSettings(); g.mOffset = v3(EDGE, 0, EDGE); g.mScale = v3(CELL, 1, CELL); g.mSampleCount = N; g.mHeightSamples.reserve(N * N);
        for (let j = 0; j < N; j++) { for (let i = 0; i < N; i++) g.mHeightSamples.push_back(heightAt(EDGE + i * CELL, EDGE + j * CELL)); if (j % 12 === 11) await new Promise(go => setTimeout(go)); }
        const s = new J.BodyCreationSettings(made(g), r3(0, 0, 0), q4([0, 0, 0, 1]), J.EMotionType_Static, STILL); s.mFriction = 0.7; bodies.AddBody(bodies.CreateBody(s).GetID(), J.EActivation_DontActivate); J.destroy(s); J.destroy(g);
    }

    // --- Lumi ---
    const cs = new J.CharacterVirtualSettings(), pill = new J.CapsuleShape(TALL - WIDE, WIDE, null);
    cs.mShape = pill; cs.mMass = 60; cs.mMaxStrength = 260; cs.mMaxSlopeAngle = 0.98; cs.mCharacterPadding = 0.03; cs.mPenetrationRecoverySpeed = 1; cs.mPredictiveContactDistance = 0.1; cs.mBackFaceMode = J.EBackFaceMode_CollideWithBackFaces;
    const hero = new J.CharacterVirtual(cs, r3(0, 5, 0), q4([0, 0, 0, 1]), system), step = new J.ExtendedUpdateSettings(); step.mStickToFloorStepDown = v3(0, -0.45, 0); step.mWalkStairsStepUp = v3(0, 0.5, 0);
    const F = [new J.DefaultBroadPhaseLayerFilter(jolt.GetObjectVsBroadPhaseLayerFilter(), MOVING), new J.DefaultObjectLayerFilter(jolt.GetObjectLayerPairFilter(), MOVING), new J.BodyFilter(), new J.ShapeFilter()], down = new J.Vec3(0, -GRAVITY, 0);
    const me = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, ground: false, steep: false, nx: 0, ny: 1, nz: 0, gx: 0, gy: 0, gz: 0 };
    function readMe() {
        const p = hero.GetPosition(), v = hero.GetLinearVelocity(), n = hero.GetGroundNormal(), g = hero.GetGroundVelocity(), s = hero.GetGroundState();
        me.x = p.GetX(); me.y = p.GetY() - TALL; me.z = p.GetZ(); me.vx = v.GetX(); me.vy = v.GetY(); me.vz = v.GetZ(); me.ground = s === J.EGroundState_OnGround; me.steep = s === J.EGroundState_OnSteepGround; me.nx = n.GetX(); me.ny = n.GetY(); me.nz = n.GetZ(); me.gx = g.GetX(); me.gy = g.GetY(); me.gz = g.GetZ();
    }
    system.OptimizeBroadPhase();
    return {
        me, add, pin, list,
        // stand Lumi somewhere
        put(x, y, z) { hero.SetPosition(r3(x, y + TALL + 0.05, z)); hero.SetLinearVelocity(v3(0, 0, 0)); hero.RefreshContacts(F[0], F[1], F[2], F[3], jolt.GetTempAllocator()); readMe(); },
        // wanted velocity, then one step of everything
        step(vx, vy, vz, stick = true) {
            hero.SetLinearVelocity(v3(vx, vy, vz)); step.mStickToFloorStepDown = v3(0, stick ? -0.45 : 0, 0);
            hero.ExtendedUpdate(TICK, down, step, F[0], F[1], F[2], F[3], jolt.GetTempAllocator()); jolt.Step(TICK, 1); hero.UpdateGroundVelocity(); readMe(); for (const h of list) h.read();
        },
        ready() { system.OptimizeBroadPhase(); },
        free() { for (const h of [...list]) h.remove(); J.destroy(hero); J.destroy(jolt); list.clear(); },
    };
}
