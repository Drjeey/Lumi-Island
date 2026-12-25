// Jolt's part of flying: the glade as solid shapes, and Kindle as a round body that slides off whatever it meets.
// Flight itself (lift, beats, diving) is in flight.js.
import initJolt from '../../battle/vendor/jolt-physics.wasm-compat.js';
import { heightAt, TREE, TREES, ROCKS, PILLARS, TOWERS, EMBER, SPIRES, BRAZIERS, ELDER, FROST, ICICLES, RIME, WILD, GIANTS, FERN, STORM, BEACONS, CRAGS, VOLT } from './world.js';

export const BODY = 1.5, CENTRE = 1.7;  // the round body's size, and how far above Kindle's feet its middle is
let ready = null;

export async function createSky() {
    const J = await (ready || (ready = initJolt()));
    const settings = new J.JoltSettings();
    const pairs = new J.ObjectLayerPairFilterTable(2); pairs.EnableCollision(0, 1);
    const layers = new J.BroadPhaseLayerInterfaceTable(2, 2);
    layers.MapObjectToBroadPhaseLayer(0, new J.BroadPhaseLayer(0)); layers.MapObjectToBroadPhaseLayer(1, new J.BroadPhaseLayer(1));
    settings.mObjectLayerPairFilter = pairs; settings.mBroadPhaseLayerInterface = layers;
    settings.mObjectVsBroadPhaseLayerFilter = new J.ObjectVsBroadPhaseLayerFilterTable(layers, 2, pairs, 2);
    const jolt = new J.JoltInterface(settings); J.destroy(settings);
    const system = jolt.GetPhysicsSystem(), bodies = system.GetBodyInterface();
    const vec = new J.Vec3(0, 0, 0), rvec = new J.RVec3(0, 0, 0), quat = new J.Quat(0, 0, 0, 1), none = new J.Vec3(0, 0, 0);
    const v3 = (x, y, z) => { vec.Set(x, y, z); return vec; }, r3 = (x, y, z) => { rvec.Set(x, y, z); return rvec; };
    function solid(shape, x, y, z) {
        const s = new J.BodyCreationSettings(shape, r3(x, y, z), quat, J.EMotionType_Static, 0);
        const body = bodies.CreateBody(s); J.destroy(s);
        bodies.AddBody(body.GetID(), J.EActivation_DontActivate);
    }
    const column = (x, z, r, h) => solid(new J.CylinderShape(h / 2, r, 0.05, null), x, heightAt(x, z) + h / 2, z);
    const ball = (x, y, z, r) => solid(new J.SphereShape(r, null), x, y, z);

    // the ground of the lands you can fly over
    for (const [cx, SIZE] of [[0, 130], [EMBER.x, 96], [FROST.x, 96], [WILD.x, 96], [STORM.x, 96]]) {
    const STEP = 4, side = SIZE * 2 / STEP + 1;
    const points = new J.VertexList(), faces = new J.IndexedTriangleList(), point = new J.Float3(0, 0, 0);
    for (let j = 0; j < side; j++) for (let i = 0; i < side; i++) { const x = cx + i * STEP - SIZE, z = j * STEP - SIZE; point.x = x; point.y = heightAt(x, z); point.z = z; points.push_back(point); }
    for (let j = 0; j < side - 1; j++) for (let i = 0; i < side - 1; i++) {
        const a = j * side + i, b = a + 1, c = a + side, d = c + 1;
        for (const [p, q, r] of [[a, c, b], [b, c, d]]) { const t = new J.IndexedTriangle(p, q, r, 0); faces.push_back(t); J.destroy(t); }
    }
    const mesh = new J.MeshShapeSettings(points, faces, new J.PhysicsMaterialList());
    solid(mesh.Create().Get(), 0, 0, 0);
    }

    for (const s of [...SPIRES, ...ICICLES, ...GIANTS, ...BEACONS, ...CRAGS]) column(s.x, s.z, s.r, s.h);
    ball(VOLT.x, heightAt(VOLT.x, VOLT.z) + 1.5, VOLT.z, VOLT.r);
    ball(FERN.x, heightAt(FERN.x, FERN.z) + 1.5, FERN.z, FERN.r);
    ball(RIME.x, heightAt(RIME.x, RIME.z) + 1.5, RIME.z, RIME.r);
    column(BRAZIERS[2].x, BRAZIERS[2].z, BRAZIERS[2].r, BRAZIERS[2].y - 2);
    ball(ELDER.x, heightAt(ELDER.x, ELDER.z) + 1.5, ELDER.z, ELDER.r);

    for (const t of TREES) { column(t.x, t.z, t.r, t.h * 0.6); ball(t.x, heightAt(t.x, t.z) + t.h * 0.75, t.z, 2.4 * t.r); }
    column(TREE.x, TREE.z, TREE.r - 0.4, 9); ball(TREE.x, heightAt(TREE.x, TREE.z) + 11.5, TREE.z, 5);
    for (const r of ROCKS) ball(r.x, heightAt(r.x, r.z) + r.r * 0.35, r.z, r.r);
    for (const p of PILLARS) column(p.x, p.z, p.r, 5.2);
    for (const t of TOWERS) column(t.x, t.z, t.r, t.h);

    const who = new J.CharacterVirtualSettings();
    who.mShape = new J.SphereShape(BODY, null);
    const body = new J.CharacterVirtual(who, r3(0, 30, 0), quat, system);
    J.destroy(who);
    const bp = new J.DefaultBroadPhaseLayerFilter(jolt.GetObjectVsBroadPhaseLayerFilter(), 1), layer = new J.DefaultObjectLayerFilter(jolt.GetObjectLayerPairFilter(), 1);
    const bodyFilter = new J.BodyFilter(), shapeFilter = new J.ShapeFilter(), update = new J.ExtendedUpdateSettings();
    update.mWalkStairsStepUp = none; update.mStickToFloorStepDown = none;

    return {
        // feet position in, feet position out
        place(x, y, z) { body.SetPosition(r3(x, y + CENTRE, z)); body.SetLinearVelocity(v3(0, 0, 0)); },
        move(vx, vy, vz, dt) {
            body.SetLinearVelocity(v3(vx, vy, vz));
            body.ExtendedUpdate(dt, none, update, bp, layer, bodyFilter, shapeFilter, jolt.GetTempAllocator());
            const p = body.GetPosition();
            return { x: p.GetX(), y: p.GetY() - CENTRE, z: p.GetZ() };
        },
    };
}
