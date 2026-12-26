// Jolt wrapper: the static arena, a moving platform, breakable crates and the two fighters' CharacterVirtuals.
import initJolt from '../vendor/jolt-physics.wasm-compat.js';
import { ARENA, RULES, BODY, TICK } from './data.js';

let ready = null;
export const loadJolt = () => ready || (ready = initJolt());
// Bytes of Jolt's memory in use: should return to the same level after every match
export async function joltMemory() { const J = await loadJolt(), i = J.JoltInterface.prototype; return i.sGetTotalMemory() - i.sGetFreeMemory(); }

const STILL = 0, MOVING = 1;

export async function createPhysics(arena = ARENA) {
    const J = await loadJolt();
    const settings = new J.JoltSettings();
    const pairs = new J.ObjectLayerPairFilterTable(2);
    pairs.EnableCollision(STILL, MOVING);
    pairs.EnableCollision(MOVING, MOVING);
    const layers = new J.BroadPhaseLayerInterfaceTable(2, 2);
    layers.MapObjectToBroadPhaseLayer(STILL, new J.BroadPhaseLayer(0));
    layers.MapObjectToBroadPhaseLayer(MOVING, new J.BroadPhaseLayer(1));
    settings.mObjectLayerPairFilter = pairs;
    settings.mBroadPhaseLayerInterface = layers;
    settings.mObjectVsBroadPhaseLayerFilter = new J.ObjectVsBroadPhaseLayerFilterTable(layers, 2, pairs, 2);
    const jolt = new J.JoltInterface(settings);
    J.destroy(settings);
    const system = jolt.GetPhysicsSystem();
    const bodies = system.GetBodyInterface();
    system.SetGravity(new J.Vec3(0, -RULES.gravity, 0));

    const vec = new J.Vec3(0, 0, 0), rvec = new J.RVec3(0, 0, 0), quat = new J.Quat(0, 0, 0, 1);
    const v3 = (x, y, z) => { vec.Set(x, y, z); return vec; };
    const r3 = (x, y, z) => { rvec.Set(x, y, z); return rvec; };
    const surfaces = new Map();  // body id -> surface name
    const all = [];  // every body, so the match can give its memory back

    function add(shape, x, y, z, motion, surface) {
        const s = new J.BodyCreationSettings(shape, r3(x, y, z), quat, motion, motion === J.EMotionType_Static ? STILL : MOVING);
        s.mFriction = 0.7;
        s.mRestitution = 0.15;
        const body = bodies.CreateBody(s);
        J.destroy(s);
        bodies.AddBody(body.GetID(), J.EActivation_Activate);
        surfaces.set(body.GetID().GetIndexAndSequenceNumber(), surface);
        all.push(body);
        return body;
    }
    const box = (hx, hy, hz) => new J.BoxShape(v3(hx, hy, hz), 0.05, null);

    const floorY = arena.floorY || 0;
    const slab = radius => add(new J.CylinderShape(1, radius, 0.05, null), 0, floorY - 1, 0, J.EMotionType_Static, 'stone');
    let floor = arena.open ? null : slab(arena.radius);
    // Stone standing up from the pool bed, its top level with the old floor
    if (arena.island) add(new J.CylinderShape(-floorY / 2, arena.island.r, 0.05, null), 0, floorY / 2, 0, J.EMotionType_Static, 'stone');
    for (const b of arena.blocks || []) add(box(b.hx, -floorY / 2, b.hz), b.x, floorY / 2, b.z, J.EMotionType_Static, 'stone');
    for (const l of arena.ledges) add(box(l.hx, l.hy, l.hz), l.x, l.y, l.z, J.EMotionType_Static, 'metal');
    const pillars = arena.pillars.map(p => add(new J.CylinderShape(p.h / 2, p.r, 0.05, null), p.x, floorY + p.h / 2, p.z, J.EMotionType_Static, 'stone'));
    let level = arena.water ? arena.water.low : 0;  // where the water stands, for what floats on it
    const spot = (m, t) => { const u = Math.sin(t * Math.PI * 2 / m.period + m.phase); return [m.x + m.swing[0] * u, (m.float ? level : m.y) + m.swing[1] * u, m.z + m.swing[2] * u]; };
    const movers = arena.movers.map(m => ({ m, body: add(box(m.hx, m.hy, m.hz), ...spot(m, 0), J.EMotionType_Kinematic, 'metal') }));
    const floes = new Set();  // rafts of ice, made and melted as the fight goes
    const crates = arena.crates.map(c => ({ body: add(box(0.55, 0.55, 0.55), c.x, 0.56, c.z, J.EMotionType_Dynamic, 'wood'), alive: true }));

    const bpFilter = new J.DefaultBroadPhaseLayerFilter(jolt.GetObjectVsBroadPhaseLayerFilter(), MOVING);
    const layerFilter = new J.DefaultObjectLayerFilter(jolt.GetObjectLayerPairFilter(), MOVING);
    const bodyFilter = new J.BodyFilter(), shapeFilter = new J.ShapeFilter();
    const update = new J.ExtendedUpdateSettings();
    const characters = [];

    function character(x, y, z, size = BODY) {
        const { half, radius } = size;
        const s = new J.CharacterVirtualSettings();
        const capsule = new J.CapsuleShapeSettings(half, radius);
        const lift = new J.RotatedTranslatedShapeSettings(v3(0, half + radius, 0), quat, capsule);
        s.mShape = lift.Create().Get();
        s.mMaxSlopeAngle = 50 * Math.PI / 180;
        s.mSupportingVolume = new J.Plane(J.Vec3.prototype.sAxisY(), -radius);
        s.mMaxStrength = 120;  // how hard a fighter can shove a crate
        const c = new J.CharacterVirtual(s, r3(x, y, z), quat, system);
        J.destroy(s);
        J.destroy(lift);  // releases the capsule settings it holds
        const self = {
            grounded: true, surface: 'stone',
            get pos() { const p = c.GetPosition(); return { x: p.GetX(), y: p.GetY(), z: p.GetZ() }; },
            place(x, y, z) { c.SetPosition(r3(x, y, z)); c.SetLinearVelocity(v3(0, 0, 0)); },
            // Moves with the wanted velocity and returns the velocity after collisions
            move(vx, vy, vz) {
                c.UpdateGroundVelocity();
                let gx = 0, gy = 0, gz = 0;
                if (self.grounded && vy <= 0) { const g = c.GetGroundVelocity(); gx = g.GetX(); gy = g.GetY(); gz = g.GetZ(); }
                c.SetLinearVelocity(v3(vx + gx, vy + gy, vz + gz));
                c.ExtendedUpdate(TICK, system.GetGravity(), update, bpFilter, layerFilter, bodyFilter, shapeFilter, jolt.GetTempAllocator());
                const out = c.GetLinearVelocity();
                const result = { x: out.GetX() - gx, y: out.GetY() - gy, z: out.GetZ() - gz };
                self.grounded = c.GetGroundState() === J.EGroundState_OnGround;
                if (self.grounded) self.surface = surfaces.get(c.GetGroundBodyID().GetIndexAndSequenceNumber()) || 'stone';
                return result;
            },
            destroy() { J.destroy(c); },
        };
        characters.push(self);
        return self;
    }

    const ray = new J.RRayCast(), raySettings = new J.RayCastSettings(), collector = new J.CastRayClosestHitCollisionCollector();
    // Fraction along a -> b of the first solid thing, or null
    function cast(a, b) {
        ray.mOrigin = r3(a.x, a.y, a.z);
        ray.mDirection = v3(b.x - a.x, b.y - a.y, b.z - a.z);
        collector.Reset();
        system.GetNarrowPhaseQuery().CastRay(ray, raySettings, collector, bpFilter, layerFilter, bodyFilter, shapeFilter);
        return collector.HadHit() ? collector.mHit.mFraction : null;
    }

    function drop(body) {
        all.splice(all.indexOf(body), 1);
        bodies.RemoveBody(body.GetID());
        bodies.DestroyBody(body.GetID());
    }

    let clock = 0;
    const read = body => {
        const p = body.GetPosition(), q = body.GetRotation();
        return { x: p.GetX(), y: p.GetY(), z: p.GetZ(), qx: q.GetX(), qy: q.GetY(), qz: q.GetZ(), qw: q.GetW() };
    };
    function removeCrate(crate) {
        if (!crate.alive) return;
        crate.alive = false;
        all.splice(all.indexOf(crate.body), 1);
        bodies.RemoveBody(crate.body.GetID());
        bodies.DestroyBody(crate.body.GetID());
    }

    return {
        arena, character, cast, crates, removeCrate,
        // The floor cut back to a smaller circle: whatever stood outside it falls
        setFloor(radius) {
            drop(floor);
            floor = slab(radius);
            for (const c of crates) if (c.alive) bodies.ActivateBody(c.body.GetID());
        },
        // Stone that appears and goes during a fight: the Colossus's ledges
        addBlock: b => add(box(b.hx, b.hy, b.hz), b.x, b.y, b.z, J.EMotionType_Static, 'stone'),
        removeBlock: body => drop(body),
        removePillar(i) { if (pillars[i]) { drop(pillars[i]); pillars[i] = null; } },
        addFloe(x, z, half) {
            const floe = { x, z, body: add(box(half, 0.16, half), x, level - 0.1, z, J.EMotionType_Kinematic, 'ice') };
            floes.add(floe);
            return floe;
        },
        removeFloe(floe) {
            if (!floes.delete(floe)) return;
            all.splice(all.indexOf(floe.body), 1);
            bodies.RemoveBody(floe.body.GetID());
            bodies.DestroyBody(floe.body.GetID());
        },
        step(water) {
            clock += TICK;
            if (water !== undefined && water !== null) level = water;
            for (const { m, body } of movers) body.MoveKinematic(r3(...spot(m, clock)), quat, TICK);
            for (const f of floes) f.body.MoveKinematic(r3(f.x, level - 0.1, f.z), quat, TICK);
            jolt.Step(TICK, 1);
        },
        movers: () => movers.map(({ body }) => read(body)),
        crateState: crate => (crate.alive ? read(crate.body) : null),
        pushCrate(crate, x, y, z) { if (crate.alive) { bodies.ActivateBody(crate.body.GetID()); bodies.AddImpulse(crate.body.GetID(), v3(x, y, z)); } },
        destroy() {
            characters.forEach(c => c.destroy());
            for (const body of all) { const id = body.GetID(); bodies.RemoveBody(id); bodies.DestroyBody(id); }
            for (const thing of [bpFilter, layerFilter, bodyFilter, shapeFilter, update, ray, raySettings, collector, vec, rvec, quat]) J.destroy(thing);
            J.destroy(jolt);
        },
    };
}
