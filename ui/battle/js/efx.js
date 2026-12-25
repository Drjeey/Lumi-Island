// Effekseer particle effects, drawn into the arena's own picture after the scene. The effects are the CC0
// samples in ../effects (see CREDITS.txt there). If the player cannot start, fights carry on without them.
const SOURCES = { sun: 'effects/sun/sun.efk', burst: 'effects/burst/burst.efk', flame: 'effects/flame/flame.efk', hit: 'effects/hit/hit.efkefc',
    water: 'effects/water/water.efk', splash: 'effects/splash/splash.efkefc', snow: 'effects/snow/snow.efk', thunder: 'effects/thunder/thunder.efk', nova: 'effects/nova/nova.efk', grove: 'effects/grove/grove.efk' };

export function createEfx(renderer, settings) {
    const loaded = {};
    let context = null, live = [], ending = [];  // effects that make fire until told to stop
    const efk = window.effekseer;
    const ready = !efk ? Promise.resolve(false) : new Promise(done => efk.initRuntime('vendor/effekseer.wasm', async () => {
        context = efk.createContext();
        context.init(renderer.getContext());
        context.setRestorationOfStatesFlag(false);  // asking the graphics card for its state each frame stalls it; three is reset instead
        await Promise.all(Object.entries(SOURCES).map(([name, path]) => new Promise(ok => {
            const effect = context.loadEffect(path, 1, () => { loaded[name] = effect; ok(); }, why => { console.warn('effect', path, why); ok(); });
        })));
        done(true);
    }, () => done(false)));

    // Returns the effect's handle, or null while the effect is not there. `life` (seconds) stops it making more
    function play(name, x, y, z, size = 1, { speed = 1, life = 0, tint = [255, 255, 255] } = {}) {
        if (!loaded[name]) return null;
        const handle = context.play(loaded[name], x, y, z);
        handle.setScale(size, size, size);
        const light = Math.round(255 * (0.5 + 0.5 * settings.flash));
        handle.setAllColor(tint[0], tint[1], tint[2], light);
        handle.setSpeed(speed);
        live.push(handle);
        if (life) ending.push({ handle, life });
        return handle;
    }
    // Effekseer counts in sixtieths of a second
    function update(dt) {
        if (!context || !(dt > 0)) return;
        ending = ending.filter(e => (e.life -= dt) > 0 || (e.handle.stopRoot(), false));
        context.update(dt * 60);
    }
    function draw(camera) {
        // With nothing playing there is nothing to draw, and the picture costs no more than without effects
        live = live.filter(h => h.exists);
        if (!context || !live.length) return;
        renderer.resetState();
        context.setProjectionMatrix(camera.projectionMatrix.elements);
        context.setCameraMatrix(camera.matrixWorldInverse.elements);
        context.draw();
        renderer.resetState();
    }
    const clear = () => { ending = []; live = []; if (context) context.stopAll(); };
    // Draws each effect once, out of sight, while the match loads, so the first real one doesn't stutter
    function warm(camera) {
        if (!context) return;
        for (const name of Object.keys(loaded)) play(name, 0, -80, 0, 0.1);
        for (let i = 0; i < 12; i++) context.update(1);
        draw(camera);
        clear();
    }

    return { ready, play, update, draw, clear, warm };
}
