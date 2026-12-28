// A quicker start. Three.js r128 builds its shaders one by one and waits for each, which froze the page for seconds.
// Here all of them are asked for first and built side by side by the browser; the page stays awake meanwhile.
const DONE = 0x91B1, LINKED = 0x8B82, UNIFORMS = 0x8B86;      // COMPLETION_STATUS_KHR, LINK_STATUS, ACTIVE_UNIFORMS

export async function warmUp(renderer, scene, camera, progress = () => {}) {
    const gl = renderer.getContext(); if (!gl.getExtension('KHR_parallel_shader_compile')) return false;
    const before = new Set(renderer.info.programs), checks = renderer.debug.checkShaderErrors, asked = gl.getProgramParameter;
    // Asking a shader for its inputs would wait until it is built. Say "none" for now
    renderer.debug.checkShaderErrors = false; gl.getProgramParameter = (p, what) => (what === UNIFORMS ? 0 : asked.call(gl, p, what));
    try { renderer.compile(scene, camera); } finally { delete gl.getProgramParameter; renderer.debug.checkShaderErrors = checks; }
    const made = renderer.info.programs.filter(p => !before.has(p)), limit = performance.now() + 60000;
    for (let left; performance.now() < limit && (left = made.filter(p => !gl.getProgramParameter(p.program, DONE)).length); progress(1 - left / made.length)) await new Promise(r => setTimeout(r, 30));
    for (const p of made) {
        if (!gl.getProgramParameter(p.program, LINKED)) console.error('Winterlight shader failed:', p.name, gl.getProgramInfoLog(p.program));
        const none = p.getUniforms(), real = new none.constructor(gl, p.program); none.seq = real.seq; none.map = real.map;   // the true list, now it is free
        p.usedTimes++;                                                                  // keep it while the materials let go
    }
    // Materials met the empty list, so they start afresh, and find their finished shader waiting
    const seen = new Set(); scene.traverse(o => { for (const m of [].concat(o.material || [])) if (!seen.has(m)) { seen.add(m); m.dispose(); } });
    return made.length;
}
