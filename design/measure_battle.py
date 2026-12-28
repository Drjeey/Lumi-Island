"""Measures the Battle Realm in a real window, the same way every time.

    python design/measure_battle.py              every match-up at Medium, and the arena-switch freeze
    python design/measure_battle.py <folder>     the same for another copy that has ui/battle and ui/room

It works on a throwaway copy, so nothing in the repo changes. "work" is the time to draw one frame and wait for
the graphics card, which is steadier than frames per second. "script" is the time the game's own code took in a
frame, drawing calls included. "fps" is what the screen really did. Both mean
little on battery or with other programs busy, so the power state is printed with the result.
"""
import functools, http.server, json, os, pathlib, shutil, socketserver, subprocess, sys, tempfile, threading

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / '.runtime'))
import webview  # noqa: E402

PROBE = r'''<script type="module">
const wait = ms => new Promise(r => setTimeout(r, ms)), frame = () => new Promise(r => requestAnimationFrame(r));
const out = { matches: {}, switching: {}, errors: [] };
addEventListener('error', e => out.errors.push(String(e.message)));
addEventListener('unhandledrejection', e => out.errors.push(String(e.reason)));
// how long the game's own code takes in each frame
let spent = [];
const raf = window.requestAnimationFrame.bind(window);
window.requestAnimationFrame = f => raf(t => { const a = performance.now(); f(t); if (f.name) spent.push(performance.now() - a); });
const say = step => window.pywebview && pywebview.api.progress(JSON.stringify({ step, ...out }));
try {
    while (!window.battleDebug || document.getElementById('fight').disabled) await wait(200);
    const D = battleDebug, $ = id => document.getElementById(id), gl = D.renderer.getContext(), px = new Uint8Array(4);
    Object.assign(D.settings, { quality: 'medium', audio: false, music: false, cinematics: false, reducedMotion: false });
    if (D.apply) D.apply();
    await D.efx.ready;
    await wait(8000);  // let the background painting finish

    // the longest the screen stood still while another place was picked
    if ($('arena')) for (const id of ['ruins', 'frost', 'void', 'ember']) {
        let last = await frame(), worst = 0, going = true;
        (async () => { while (going) { const now = await frame(); worst = Math.max(worst, now - last); last = now; } })();
        $('arena').value = id; $('arena').dispatchEvent(new Event('change'));
        await wait(2500); going = false;
        out.switching[id] = Math.round(worst);
    }

    const work = () => {
        const one = () => { const t = performance.now(); for (let i = 0; i < 10; i++) { D.renderer.render(D.scene, D.camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } return (performance.now() - t) / 10; };
        return +Array.from({ length: 9 }, one).sort((a, b) => a - b)[2].toFixed(1);
    };
    const fps = async ms => { let last = await frame(), n = 0; const start = last; while (last - start < ms) { last = await frame(); n++; } return +(1000 * n / (last - start)).toFixed(1); };
    const rival = $('rival');
    for (const [me, them] of [['ember', 'frost'], ['dragon', 'abyss'], ['gargoyle', 'dragon']]) {
        say(me);
        if (![...rival.options].some(o => o.value === me)) continue;  // an older copy without creatures
        rival.value = them; rival.dispatchEvent(new Event('change')); D.choose(me); await wait(800);
        await D.start('training');
        const [p, f] = D.match.fighters;
        p.body.place(-2.5, 0.05, 1); p.pos = p.body.pos; f.body.place(2.5, 0.05, 1); f.pos = f.body.pos;
        await wait(2500);
        const drawn = work();
        spent = [];
        const rate = await fps(4000), script = +(spent.reduce((a, b) => a + b, 0) / Math.max(1, spent.length)).toFixed(1);
        out.matches[`${me} v ${them}`] = { work: drawn, fps: rate, script, calls: D.renderer.info.render.calls, width: D.renderer.domElement.width };
        document.querySelector('[data-act=quit]').click(); await wait(500);
    }
    // the three bosses, each in its last phase, where the most is on screen
    for (const [button, name] of [['bossFight', 'warden'], ['titanFight', 'colossus'], ['serpentFight', 'serpent']]) {
        if (!$(button)) continue;
        say(name);
        $(button).click();
        while (D.mode !== 'fight' || !D.match.boss) await wait(200);
        const m = D.match, b = m.boss;
        m.fighters[0].safe = 1e9;
        for (const phase of [2, 3]) {
            b.scene = 1; await wait(400);
            if (b.points) b.points.forEach(p => { if (p.phase < phase) p.hp = 0; });
            else m.fighters[1].hp = phase === 2 ? 239 : 119;
            while (b.phase < phase) await wait(100);
        }
        b.scene = 1; await wait(3000);
        const drawn = work();
        spent = [];
        const rate = await fps(4000), script = +(spent.reduce((a, c) => a + c, 0) / Math.max(1, spent.length)).toFixed(1);
        out.matches[`boss ${name}`] = { work: drawn, fps: rate, script, calls: D.renderer.info.render.calls, width: D.renderer.domElement.width };
        document.querySelector('[data-act=quit]').click(); await wait(800);
    }
} catch (error) { out.errors.push(String(error && error.stack || error)); }
await pywebview.api.report(JSON.stringify(out));
</script>'''


def power():
    if os.name != 'nt':
        return 'unknown'
    ask = "$b = Get-CimInstance Win32_Battery; \"$(if ($b.BatteryStatus -eq 1) {'on BATTERY'} else {'on mains'}), processor $((Get-CimInstance Win32_Processor).LoadPercentage)% busy\""
    return subprocess.run(['powershell', '-NoProfile', '-Command', ask], capture_output=True, text=True).stdout.strip()


def main():
    source = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ROOT)
    print('Before:', power(), flush=True)
    site = pathlib.Path(tempfile.mkdtemp(prefix='lumi-measure-'))
    shutil.copytree(source / 'ui/battle', site / 'battle')
    shutil.copytree(source / 'ui/room/js/vendor', site / 'room/js/vendor')
    page = site / 'battle/index.html'
    html = page.read_text(encoding='utf-8').replace("script-src 'self'", "script-src 'self' 'unsafe-inline'")
    page.write_text(html.replace('</body>', PROBE + '</body>'), encoding='utf-8')

    class Quiet(http.server.SimpleHTTPRequestHandler):
        extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript', '.wasm': 'application/wasm'}

        def log_message(self, *args):
            pass

    server = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(site)))
    server.daemon_threads = True
    threading.Thread(target=server.serve_forever, daemon=True).start()
    result, partial = [], []

    class Api:
        def progress(self, text):
            partial.append(text)

        def report(self, text):
            result.append(text)
            threading.Timer(0.3, window.destroy).start()

    window = webview.create_window('Measuring the Battle Realm', f'http://127.0.0.1:{server.server_address[1]}/battle/index.html',
                                   js_api=Api(), width=1280, height=760, on_top=True)
    limit = threading.Timer(420, window.destroy)
    limit.daemon = True
    limit.start()
    webview.start(private_mode=True)
    server.shutdown()
    shutil.rmtree(site, ignore_errors=True)
    print(json.dumps(json.loads(result[0]), indent=1) if result else 'No result: the window closed or timed out. Got as far as: ' + (partial[-1] if partial else 'loading'))
    print('After:', power())


if __name__ == '__main__':
    main()
