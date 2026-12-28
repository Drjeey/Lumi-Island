// One wave formula, used by physics here and by the water shader, so what floats sits on what you see.
import { floorAt, smooth, CAVES, inCaves } from './world.js';

// direction x, direction z, waves per metre (radians), height, speed
export const WAVES = [[0.28, 0.96, 0.21, 0.17, 1.15], [-0.62, 0.78, 0.37, 0.09, 1.5], [0.86, 0.5, 0.62, 0.05, 2.0], [-0.2, -0.98, 0.98, 0.026, 2.6]];
export const calm = depth => 0.18 + 0.82 * smooth(0, 6, depth);  // waves shrink over the shallows
export const hush = (x, z) => 1 - 0.88 * (1 - smooth(0.62, 0.95, inCaves(x, z)));  // and the lake under the hill hardly moves

export const wind = { swell: 1 };  // the weather makes them higher or lower, up to twice

export function waterAt(x, z, t) {
    let h = 0;
    for (const [dx, dz, k, a, w] of WAVES) h += Math.sin((x * dx + z * dz) * k - t * w) * a;
    return h * wind.swell * calm(-floorAt(x, z)) * hush(x, z);
}
export function slopeAt(x, z, t, out = { x: 0, z: 0 }) {
    const e = 0.4, h = waterAt(x, z, t);
    out.x = (waterAt(x + e, z, t) - h) / e; out.z = (waterAt(x, z + e, t) - h) / e;
    return out;
}
const n = v => v.toFixed(4);
export const WAVES_GLSL = `
float calm(float d){ return 0.18 + 0.82*smoothstep(0.0,6.0,d); }
float hush(vec2 p){ return 1.0 - 0.88*(1.0 - smoothstep(0.62,0.95,length((p - vec2(${n(CAVES.x)},${n(CAVES.z)}))/vec2(${n(CAVES.rx)},${n(CAVES.rz)})))); }
vec3 wave(vec2 p, float t){  // height, slope x, slope z
    vec3 o = vec3(0.0); float s;
    ${WAVES.map(([dx, dz, k, a, w]) => `s=(p.x*${n(dx)}+p.y*${n(dz)})*${n(k)}-t*${n(w)}; o+=vec3(sin(s)*${n(a)}, cos(s)*${n(a * k)}*vec2(${n(dx)},${n(dz)}));`).join('\n    ')}
    return o;
}`;
