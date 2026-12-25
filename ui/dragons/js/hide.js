// The skin of a dragon: scales, belly plates and a little ember light in the cracks, worked out from where each
// point sits on the resting body, so it stays put while the body moves. No picture files.
const THREE = window.THREE;

const NOISE = `
varying vec3 vBind;
varying float vBelly;
varying float vEmber;
vec3 cellPoint(vec3 c) { return fract(sin(vec3(dot(c, vec3(127.1, 311.7, 74.7)), dot(c, vec3(269.5, 183.3, 246.1)), dot(c, vec3(113.5, 271.9, 124.6)))) * 43758.5453); }
// x: distance to the nearest scale centre, y: to the next one, z: a number for this scale
vec3 cells(vec3 p) {
    vec3 base = floor(p - 0.5);
    float near = 8.0, next = 8.0, id = 0.0;
    for (int k = 0; k < 2; k++) for (int j = 0; j < 2; j++) for (int i = 0; i < 2; i++) {
        vec3 c = base + vec3(float(i), float(j), float(k)), r = cellPoint(c);
        float d = length(c + 0.25 + r * 0.5 - p);
        if (d < near) { next = near; near = d; id = r.x; } else if (d < next) next = d;
    }
    return vec3(near, next, id);
}
`;

// the light that outlines a dragon takes the colour of the land it stands in
export const rim = { value: new THREE.Color(0xC07840) };

export function hideMaterial(size, options) {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.08, ...options });
    m.onBeforeCompile = shader => {
        shader.uniforms.uRim = rim;
        shader.vertexShader = 'attribute float belly;\nattribute float ember;\nvarying vec3 vBind;\nvarying float vBelly;\nvarying float vEmber;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vBind = position; vBelly = belly; vEmber = ember;');
        shader.fragmentShader = 'uniform vec3 uRim;\n' + NOISE + shader.fragmentShader
            .replace('#include <color_fragment>', `#include <color_fragment>
                // scales grow smaller where the skin is thin, the belly wears broad overlapping plates
                vec3 q = vBind * ${size.toFixed(1)} * vec3(1.0, 1.0, 0.8);
                vec3 cell = cells(q);
                float crack = 1.0 - smoothstep(0.02, 0.16, cell.y - cell.x);
                float dome = 1.0 - smoothstep(0.1, 0.75, cell.x);
                float row = fract((vBind.z + vBind.y * 0.9) * 6.5);
                float plate = smoothstep(0.0, 0.16, row) * (0.55 + 0.45 * row);
                // along the backbone the scales grow into overlapping keeled plates
                float spine = (1.0 - smoothstep(0.05, 0.2, abs(vBind.x))) * smoothstep(1.2, 2.0, vBind.y) * (1.0 - vBelly);
                float keel = fract(vBind.z * 7.0 + abs(vBind.x) * 4.0);
                float height = mix(dome * 0.8 - crack * 0.6 + cell.z * 0.25, plate, vBelly);
                height = mix(height, keel * (1.2 - abs(vBind.x) * 4.0), spine);
                float fade = 1.0 - smoothstep(0.35, 0.9, length(fwidth(q)));
                float blotch = cells(vBind * 2.3).z;
                diffuseColor.rgb *= mix(1.0, mix(0.72 + cell.z * 0.5, 0.82 + plate * 0.28, vBelly), 0.4 + 0.6 * fade);
                diffuseColor.rgb *= 1.0 - mix(crack * 0.55, 1.0 - smoothstep(0.0, 0.12, row), vBelly) * fade * 0.8;
                diffuseColor.rgb *= 0.84 + blotch * 0.3;
                diffuseColor.rgb *= 1.0 - spine * (0.25 + 0.3 * (1.0 - smoothstep(0.0, 0.2, keel))) * fade;`)
            .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
                roughnessFactor = clamp(roughnessFactor + crack * 0.3 - dome * 0.14 + (blotch - 0.5) * 0.2, 0.25, 1.0);`)
            .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
                {
                    float h = height * ${(0.2 / size).toFixed(4)} * fade;
                    vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
                    vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
                    float det = dot(sx, r1);
                    normal = normalize(abs(det) * normal - sign(det) * (dFdx(h) * r1 + dFdy(h) * r2));
                }`)
            .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
                totalEmissiveRadiance += vec3(1.0, 0.34, 0.06) * vEmber * crack * fade * smoothstep(0.35, 0.8, blotch) * 0.9;
                {
                    float edge = pow(1.0 - clamp(abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0), 3.0);
                    vec3 sheen = 0.5 + 0.5 * cos(6.2832 * (cell.z * 0.35 + edge + vec3(0.0, 0.33, 0.67)));
                    totalEmissiveRadiance += uRim * edge * 0.55 * (0.35 + dome) + sheen * edge * dome * fade * 0.07;
                }`);
    };
    m.extensions = { derivatives: true };
    return m;
}
