// Jolt for the lagoon: sand, rocks and jetty that stay put, things that float or sink, and Lumi's own body.
import { loadJolt } from '../../battle/js/physics.js';
import { TICK, GRID, HALF, heights, floorAt, rocks, rockSkin, solids, SLAB, LIGHTHOUSE, palms, JETTY, LANDING, ISLAND_PALMS, PROPS, flowAt } from './world.js';
import { blocks, pillars, domes, DOORS, SHELF } from './city.js';
import { rockface, CURTAIN, SEAL, GREAT, MIRRORS, HOARD } from './caves.js';
import { POSTS, STONES } from './tropics.js';
import { SKYISLES, topOf, bottomOf, outOf } from './skyland.js';
import { LEAVES, COLUMNS, FOUNTAIN } from './skywater.js';
import { DOOR, COLUMNS_ } from './abyss.js';
import { HULLS, CABIN, SLEEPER } from './oldsea.js';
import { RINGSTONES } from './world.js';
import { waterAt, slopeAt } from './waves.js';

const STILL = 0, MOVING = 1, SIGHT = 2;  // SIGHT is only for the camera's ray: it meets still things
const GRAVITY = 14;

export async function createPhysics() {
    const J = await loadJolt();
    const settings = new J.JoltSettings();
    const pairs = new J.ObjectLayerPairFilterTable(3);
    pairs.EnableCollision(STILL, MOVING);
    pairs.EnableCollision(MOVING, MOVING);
    pairs.EnableCollision(STILL, SIGHT);
    const layers = new J.BroadPhaseLayerInterfaceTable(3, 2);
    layers.MapObjectToBroadPhaseLayer(STILL, new J.BroadPhaseLayer(0));
    layers.MapObjectToBroadPhaseLayer(MOVING, new J.BroadPhaseLayer(1));
    layers.MapObjectToBroadPhaseLayer(SIGHT, new J.BroadPhaseLayer(1));
    settings.mObjectLayerPairFilter = pairs;
    settings.mBroadPhaseLayerInterface = layers;
    settings.mObjectVsBroadPhaseLayerFilter = new J.ObjectVsBroadPhaseLayerFilterTable(layers, 2, pairs, 3);
    const jolt = new J.JoltInterface(settings);
    J.destroy(settings);
    const system = jolt.GetPhysicsSystem(), bodies = system.GetBodyInterface();

    const vec = new J.Vec3(0, 0, 0), up = new J.Vec3(0, 1, 0), pull = new J.Vec3(0, -GRAVITY, 0), stream = new J.Vec3(0, 0, 0);
    const rvec = new J.RVec3(0, 0, 0), quat = new J.Quat(0, 0, 0, 1);
    system.SetGravity(pull);
    const v3 = (x, y, z) => { vec.Set(x, y, z); return vec; };
    const r3 = (x, y, z) => { rvec.Set(x, y, z); return rvec; };
    const all = [];

    function add(shape, x, y, z, moving, tune) {
        const s = new J.BodyCreationSettings(shape, r3(x, y, z), quat, moving ? J.EMotionType_Dynamic : J.EMotionType_Static, moving ? MOVING : STILL);
        s.mFriction = 0.7;
        if (tune) tune(s);
        const body = bodies.CreateBody(s);
        J.destroy(s);
        bodies.AddBody(body.GetID(), J.EActivation_Activate);
        all.push(body);
        return body;
    }
    const made = s => { const r = s.Create(); if (r.HasError()) throw new Error(r.GetError().c_str()); return r.Get(); };

    // --- what stays put ---
    const land = new J.HeightFieldShapeSettings();
    land.mOffset = v3(-HALF, 0, -HALF);
    land.mScale = v3(1, 1, 1);
    land.mSampleCount = GRID;
    land.mHeightSamples.reserve(heights.length);
    for (const h of heights) land.mHeightSamples.push_back(h);
    add(made(land), 0, 0, 0, false);
    J.destroy(land);
    for (const r of rocks) {
        const hull = new J.ConvexHullShapeSettings();
        for (let i = 0; i < 72; i++) {  // evenly spread points
            const y = 1 - (i + 0.5) / 36, w = Math.sqrt(1 - y * y), a = i * 2.39996, x = Math.cos(a) * w, z = Math.sin(a) * w, d = rockSkin(x, y, z, r.seed);
            hull.mPoints.push_back(v3(x * d * r.rx, y * d * r.ry, z * d * r.rz));
        }
        add(made(hull), r.x, r.y, r.z, false);
        J.destroy(hull);
    }
    for (const b of solids) add(new J.SphereShape(b.r, null), b.x, b.y, b.z, false);
    const box = (x, y, z) => new J.BoxShape(v3(x, y, z), 0.04, null);
    for (const j of [JETTY, LANDING]) add(box(j.half, j.thick, (j.z1 - j.z0) / 2), j.x, j.y - j.thick, (j.z0 + j.z1) / 2, false);
    const turned = (half, x, y, z, turn = 0) => { quat.Set(0, Math.sin(turn / 2), 0, Math.cos(turn / 2)); const b = add(box(...half), x, y, z, false); quat.Set(0, 0, 0, 1); return b; };
    // Doors stay shut until open() takes them away: the old vault's slab, the palace, the shelf in the library
    const shut = { vault: turned(SLAB.half, SLAB.x, SLAB.y + SLAB.half[1] - 0.5, SLAB.z, SLAB.turn) };
    for (const [key, d] of [['palace', DOORS], ['shelf', SHELF]]) shut[key] = turned(d.half, d.x, d.y + d.half[1], d.z);
    // The hollow hill: every triangle of its rock, inside and out. A wall of crystal and a crystal door are shut in it
    const triangles = new J.TriangleList(), materials = new J.PhysicsMaterialList(); triangles.resize(rockface.index.length / 3);
    for (let i = 0; i < rockface.index.length; i += 3) { const t = triangles.at(i / 3); for (let c = 0; c < 3; c++) { const v = t.get_mV(c), a = rockface.index[i + c] * 3; v.x = rockface.pos[a]; v.y = rockface.pos[a + 1]; v.z = rockface.pos[a + 2]; } }
    const hill = new J.MeshShapeSettings(triangles, materials); add(made(hill), 0, 0, 0, false); J.destroy(hill); J.destroy(triangles); J.destroy(materials);
    for (const [key, d] of [['curtain', CURTAIN], ['seal', SEAL]]) shut[key] = turned(d.half, d.x, d.y + d.half[1], d.z, d.turn);
    add(new J.CylinderShape(GREAT.h / 2, GREAT.r, 0.05, null), GREAT.x, GREAT.y + GREAT.h / 2 - 0.5, GREAT.z, false);
    for (const m of MIRRORS) add(new J.CylinderShape(1.4, 0.65, 0.05, null), m.x, m.y + 1.2, m.z, false);
    add(new J.SphereShape(0.8, null), HOARD.x, HOARD.y + 0.2, HOARD.z, false);
    // The walls, columns and dome of Sunken Atlantis
    for (const b of blocks) turned([b.hx, b.hy, b.hz], b.x, b.y, b.z, b.turn);
    for (const p of pillars) add(new J.CylinderShape(p.h / 2, p.r, 0.05, null), p.x, p.y + p.h / 2, p.z, false);
    for (const d of domes) {
        const cap = new J.ConvexHullShapeSettings();
        for (let i = 0; i < 4; i++) for (let k = 0; k < 14; k++) { const u = i / 4 * Math.PI / 2, a = k / 14 * Math.PI * 2; cap.mPoints.push_back(v3(Math.cos(u) * Math.cos(a) * d.r, Math.sin(u) * d.h, Math.cos(u) * Math.sin(a) * d.r)); }
        cap.mPoints.push_back(v3(0, d.h, 0)); add(made(cap), d.x, d.y, d.z, false); J.destroy(cap);
    }
    // Tropical Paradise: huts and poles, and the stones that lie in the brook until they are rolled away
    for (const p of POSTS) add(new J.CylinderShape(p.h / 2, p.r, 0.05, null), p.x, p.y + p.h / 2, p.z, false);
    STONES.forEach((p, i) => { shut['stone' + i] = add(new J.SphereShape(p.r, null), p.x, p.y + p.r * 0.7, p.z, false); });
    for (const p of [...palms, ...ISLAND_PALMS]) add(new J.CylinderShape(2.5, 0.28, 0.05, null), p.x, p.y + 2, p.z, false);

    // The Abyss and the Forgotten Ocean: columns, hulls, and two doors
    for (const p of [...COLUMNS_, ...COLUMNS]) add(new J.CylinderShape(p.h / 2, p.r, 0.05, null), p.x, p.y + p.h / 2, p.z, false);
    for (const h of HULLS) turned(h.half, h.x, h.y, h.z, h.turn);
    for (const p of RINGSTONES) turned([0.85, p.h / 2, 0.45], p.x, p.y + p.h / 2 - 0.4, p.z, p.a);
    for (const [p, up] of [[SLEEPER.head, 1.5], [SLEEPER.hand, 0.3]]) add(new J.SphereShape(p.r, null), p.x, p.y + up, p.z, false);
    shut.hush = turned(DOOR.half, DOOR.x, DOOR.y + DOOR.half[1] - 0.4, DOOR.z, DOOR.turn); shut.cabin = turned(CABIN.half, CABIN.x, CABIN.y + 2.2, CABIN.z, CABIN.turn);
    // The islands in the air: meadow, lake bed and underside as one skin, and the leaves between them
    for (const i of SKYISLES) {
        const N = 44, M = 13, at = (k, m, low) => { const a = k / N * Math.PI * 2, d = m / M; let far = i.r; for (let n = 0; n < 6; n++) far = i.r / Math.max(0.01, outOf(i, i.x + Math.cos(a) * i.r, i.z + Math.sin(a) * i.r)); const x = i.x + Math.cos(a) * far * d * 0.999, z = i.z + Math.sin(a) * far * d * 0.999; return [x, low ? bottomOf(i, x, z) : topOf(i, x, z), z]; };
        const list = []; for (const low of [false, true]) for (let m = 0; m < M; m++) for (let k = 0; k < N; k++) { const a = at(k, m, low), b = at(k + 1, m, low), c = at(k, m + 1, low), d = at(k + 1, m + 1, low); if (low) { list.push([a, b, d]); if (m) list.push([a, d, c]); else list[list.length - 1] = [a, d, c]; } else { list.push([a, d, b]); if (m) list.push([a, c, d]); else list[list.length - 1] = [a, c, d]; } }
        for (let k = 0; k < N; k++) { const a = at(k, M, false), b = at(k + 1, M, false), c = at(k, M, true), d = at(k + 1, M, true); list.push([a, d, b], [a, c, d]); }
        const t3 = new J.TriangleList(), none = new J.PhysicsMaterialList(); t3.resize(list.length);
        list.forEach((t, n) => { const q = t3.at(n); for (let c = 0; c < 3; c++) { const v = q.get_mV(c); v.x = t[c][0]; v.y = t[c][1]; v.z = t[c][2]; } });
        const skin = new J.MeshShapeSettings(t3, none); add(made(skin), 0, 0, 0, false); J.destroy(skin); J.destroy(t3); J.destroy(none);
    }
    for (const p of LEAVES) add(new J.CylinderShape(0.14, p.r, 0.04, null), p.x, p.y - 0.14, p.z, false);
    add(new J.CylinderShape(0.7, 0.8, 0.05, null), FOUNTAIN.x, FOUNTAIN.y + 0.5, FOUNTAIN.z, false);

    add(new J.CylinderShape(LIGHTHOUSE.h / 2, LIGHTHOUSE.r, 0.05, null), LIGHTHOUSE.x, LIGHTHOUSE.y + LIGHTHOUSE.h / 2 - 0.5, LIGHTHOUSE.z, false);

    // --- what floats or sinks ---
    const props = PROPS.map(p => {
        const shape = p.box ? box(...p.box) : p.h ? new J.CylinderShape(p.h / 2, p.r, 0.05, null) : new J.SphereShape(p.r, null);
        const body = add(shape, p.x, p.y || Math.max(0.1, floorAt(p.x, p.z)) + 0.7, p.z, true, s => {
            s.mOverrideMassProperties = J.EOverrideMassProperties_CalculateInertia;
            s.mMassPropertiesOverride.mMass = p.mass;
            s.mRestitution = p.bounce || 0.1;
            s.mAngularDamping = 0.35;
            s.mAllowSleeping = false;  // the sea never rests
        });
        return { ...p, body, wet: false };
    });
    system.OptimizeBroadPhase();

    const bp = new J.DefaultBroadPhaseLayerFilter(jolt.GetObjectVsBroadPhaseLayerFilter(), MOVING), layer = new J.DefaultObjectLayerFilter(jolt.GetObjectLayerPairFilter(), MOVING);
    const sightBp = new J.DefaultBroadPhaseLayerFilter(jolt.GetObjectVsBroadPhaseLayerFilter(), SIGHT), sight = new J.DefaultObjectLayerFilter(jolt.GetObjectLayerPairFilter(), SIGHT);
    const anyBody = new J.BodyFilter(), anyShape = new J.ShapeFilter(), stairs = new J.ExtendedUpdateSettings();

    // --- Lumi: an upright capsule, moved by swimmer.js ---
    const half = 0.18, radius = 0.62;
    const cs = new J.CharacterVirtualSettings(), capsule = new J.CapsuleShapeSettings(half, radius), lifted = new J.RotatedTranslatedShapeSettings(v3(0, half + radius, 0), quat, capsule);
    cs.mShape = made(lifted);
    cs.mMaxSlopeAngle = 50 * Math.PI / 180;
    cs.mSupportingVolume = new J.Plane(up, -radius);
    cs.mMass = 40;
    cs.mMaxStrength = 220;
    const lumi = new J.CharacterVirtual(cs, r3(0, 5, 0), quat, system);
    J.destroy(cs); J.destroy(lifted);
    const me = {
        grounded: false, x: 0, y: 0, z: 0,
        place(x, y, z) { lumi.SetPosition(r3(x, y, z)); lumi.SetLinearVelocity(v3(0, 0, 0)); me.x = x; me.y = y; me.z = z; me.grounded = false; },
        // Moves with the wanted velocity (changed in place to what collisions left of it). Swimming skips stairs and floors.
        move(v, swimming) {
            let gx = 0, gy = 0, gz = 0;
            if (me.grounded && !swimming && v.y <= 0) { lumi.UpdateGroundVelocity(); const g = lumi.GetGroundVelocity(); gx = g.GetX(); gy = g.GetY(); gz = g.GetZ(); }
            lumi.SetLinearVelocity(v3(v.x + gx, v.y + gy, v.z + gz));
            if (swimming) lumi.Update(TICK, v3(0, 0, 0), bp, layer, anyBody, anyShape, jolt.GetTempAllocator());
            else lumi.ExtendedUpdate(TICK, pull, stairs, bp, layer, anyBody, anyShape, jolt.GetTempAllocator());
            const out = lumi.GetLinearVelocity();
            v.x = out.GetX() - gx; v.y = out.GetY() - gy; v.z = out.GetZ() - gz;
            me.grounded = lumi.GetGroundState() === J.EGroundState_OnGround;
            const p = lumi.GetPosition();
            me.x = p.GetX(); me.y = p.GetY(); me.z = p.GetZ();
        },
    };

    // A round body for the boat and the submarine: it slides along what stays put and shoves what floats
    const hulls = [];
    function hull(r, x, y, z) {
        const hs = new J.CharacterVirtualSettings(); hs.mShape = new J.SphereShape(r, null); hs.mMass = 400; hs.mMaxStrength = 900; hs.mSupportingVolume = new J.Plane(new J.Vec3(0, 1, 0), -r);
        const body = new J.CharacterVirtual(hs, r3(x, y, z), quat, system); J.destroy(hs); hulls.push(body);
        const h = {
            x, y, z,
            place(a, b, c) { body.SetPosition(r3(a, b, c)); body.SetLinearVelocity(v3(0, 0, 0)); h.x = a; h.y = b; h.z = c; },
            move(v) {
                body.SetLinearVelocity(v3(v.x, v.y, v.z)); body.Update(TICK, v3(0, 0, 0), bp, layer, anyBody, anyShape, jolt.GetTempAllocator());
                const out = body.GetLinearVelocity(); v.x = out.GetX(); v.y = out.GetY(); v.z = out.GetZ();
                const p = body.GetPosition(); h.x = p.GetX(); h.y = p.GetY(); h.z = p.GetZ();
            },
        };
        return h;
    }

    const ray = new J.RRayCast(), raySettings = new J.RayCastSettings(), closest = new J.CastRayClosestHitCollisionCollector();
    const flow = { x: 0, y: 0, z: 0 }, slope = { x: 0, z: 0 };
    let held = null;
    const hold = { x: 0, y: 0, z: 0 };
    const at = body => { const p = body.GetPosition(); return { x: p.GetX(), y: p.GetY(), z: p.GetZ() }; };

    function float(p, t, events) {
        const { x, y, z } = at(p.body), water = waterAt(x, z, t), size = p.r || Math.hypot(...p.box);
        const wet = y < water;
        if (wet !== p.wet) {
            const v = p.body.GetLinearVelocity(), speed = Math.abs(v.GetY());
            if (speed > 1.6) events.push({ type: 'splash', x, y: water, z, size: Math.min(1.6, size * (0.45 + speed * 0.11)), from: p.kind });
            p.wet = wet;
        }
        if (y - size > water || p === held) return;
        slopeAt(x, z, t, slope);
        const l = 1 / Math.hypot(slope.x, 1, slope.z);
        flowAt(x, y, z, flow);
        up.Set(-slope.x * l, l, -slope.z * l);
        stream.Set(flow.x, flow.y, flow.z);
        bodies.ApplyBuoyancyImpulse(p.body.GetID(), r3(x, water, z), up, p.lift, 0.6, 0.25, stream, pull, TICK);
    }

    return {
        me, props, hull,
        step(t) {
            const events = [];
            for (const p of props) float(p, t, events);
            if (held) { const p = at(held.body), k = 14; bodies.SetLinearVelocity(held.body.GetID(), v3((hold.x - p.x) * k, (hold.y - p.y) * k, (hold.z - p.z) * k)); }
            jolt.Step(TICK, 1);
            return events;
        },
        pose(p) { const q = p.body.GetRotation(); return { ...at(p.body), qx: q.GetX(), qy: q.GetY(), qz: q.GetZ(), qw: q.GetW() }; },
        // The nearest thing small enough to lift
        reach(x, y, z, far = 2.3) {
            let best = null, near = far;
            for (const p of props) { if (p.fixed || p === held) continue; const b = at(p.body), d = Math.hypot(b.x - x, b.y - y, b.z - z); if (d < near) { near = d; best = p; } }
            return best;
        },
        get held() { return held; },
        take(p) { held = p; },
        carryTo(x, y, z) { hold.x = x; hold.y = y; hold.z = z; },
        release(vx, vy, vz) { if (held) bodies.SetLinearVelocity(held.body.GetID(), v3(vx, vy, vz)); held = null; },
        put(p, x, y, z) { bodies.SetPosition(p.body.GetID(), r3(x, y, z), J.EActivation_Activate); bodies.SetLinearVelocity(p.body.GetID(), v3(0, 0, 0)); p.wet = false; },
        // How far along a to b the view is clear, 0 to 1
        clear(a, b) {
            ray.mOrigin = r3(a.x, a.y, a.z);
            ray.mDirection = v3(b.x - a.x, b.y - a.y, b.z - a.z);
            closest.Reset();
            system.GetNarrowPhaseQuery().CastRay(ray, raySettings, closest, sightBp, sight, anyBody, anyShape);
            return closest.HadHit() ? closest.mHit.mFraction : 1;
        },
        open(key = 'vault') { const b = shut[key]; if (!b) return; bodies.RemoveBody(b.GetID()); bodies.DestroyBody(b.GetID()); all.splice(all.indexOf(b), 1); shut[key] = null; },
        destroy() {
            J.destroy(lumi); hulls.forEach(h => J.destroy(h));
            for (const b of all) { const id = b.GetID(); bodies.RemoveBody(id); bodies.DestroyBody(id); }
            for (const x of [bp, layer, sightBp, sight, anyBody, anyShape, stairs, ray, raySettings, closest, vec, up, pull, stream, rvec, quat]) J.destroy(x);
            J.destroy(jolt);
        },
    };
}
