// Readies every shader at once. Three.js asks after each program as soon as it is made, and so waits for the graphics
// driver eighty times in a row. Here a stand-in renderer hands all of them to the driver first and asks nothing, so they
// are made side by side while the physics loads. The real renderer then finds them ready.
export function warmShaders(renderer, scene, camera) {
    const gl = renderer.getContext(), ext = gl.getExtension('KHR_parallel_shader_compile'), made = [];
    if (!ext) return { ready: Promise.resolve(), done() {} };
    const answers = {
        createProgram: () => { const p = gl.createProgram(); made.push(p); return p; },
        getProgramParameter: (p, q) => (q === gl.LINK_STATUS ? true : 0), getShaderParameter: () => true, getProgramInfoLog: () => '', getShaderInfoLog: () => '',
    }, calls = {};
    const quiet = new Proxy(gl, { get(t, k) { if (answers[k]) return answers[k]; const v = t[k]; return typeof v === 'function' ? calls[k] || (calls[k] = v.bind(t)) : v; } });
    try {
        const stand = new window.THREE.WebGLRenderer({ canvas: renderer.domElement, context: quiet, antialias: true });
        stand.shadowMap.enabled = renderer.shadowMap.enabled; stand.shadowMap.type = renderer.shadowMap.type; stand.outputEncoding = renderer.outputEncoding; stand.toneMapping = renderer.toneMapping;
        stand.compile(scene, camera);
    } catch (e) { console.warn('Shaders are made one by one:', e); }
    renderer.resetState();
    const until = performance.now() + 25000, all = () => made.every(p => gl.getProgramParameter(p, ext.COMPLETION_STATUS_KHR));
    return {
        ready: new Promise(done => { const look = () => (all() || performance.now() > until ? done() : setTimeout(look, 20)); look(); }),
        done() { for (const p of made) gl.deleteProgram(p); made.length = 0; },
    };
}
