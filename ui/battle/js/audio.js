// Every sound is synthesised here: no files. Off until you turn it on, as in Lumi's other worlds.
export function createAudio(settings) {
    let ac = null, master = null, noise = null, beat = 0, nextBeat = 0;

    function ready() {
        if (!settings.sound) return false;
        if (!ac) {
            ac = new (window.AudioContext || window.webkitAudioContext)();
            master = ac.createGain(); master.connect(ac.destination);
            noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
            const d = noise.getChannelData(0);
            for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        }
        if (ac.state === 'suspended') ac.resume();
        master.gain.value = settings.volume;
        return true;
    }
    function tone(from, to, length, type = 'sine', volume = 0.1, at = 0) {
        const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
        o.type = type;
        o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + length);
        g.gain.setValueAtTime(volume, t); g.gain.exponentialRampToValueAtTime(0.0001, t + length);
        o.connect(g); g.connect(master); o.start(t); o.stop(t + length + 0.02);
    }
    function hiss(length, from, to, volume = 0.1, at = 0) {
        const t = ac.currentTime + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
        s.buffer = noise; f.type = 'bandpass'; f.Q.value = 0.9;
        f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + length);
        g.gain.setValueAtTime(volume, t); g.gain.exponentialRampToValueAtTime(0.0001, t + length);
        s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + length + 0.02);
    }
    const voices = {
        fire: () => hiss(0.22, 1400, 300, 0.22),
        ice: () => { tone(1900, 900, 0.18, 'triangle', 0.07); tone(2600, 1500, 0.14, 'sine', 0.04, 0.03); },
        volt: () => { tone(90, 1400, 0.09, 'sawtooth', 0.06); hiss(0.1, 6000, 2500, 0.14); tone(1700, 200, 0.07, 'square', 0.03, 0.05); },
        cosmic: () => { tone(660, 1320, 0.3, 'sine', 0.06); tone(990, 1980, 0.3, 'sine', 0.04, 0.06); tone(120, 60, 0.3, 'sine', 0.12); },
        nature: () => { tone(520, 300, 0.09, 'triangle', 0.1); tone(780, 500, 0.09, 'triangle', 0.07, 0.07); },
        void: () => { tone(80, 420, 0.28, 'sine', 0.12); hiss(0.25, 200, 900, 0.08); },
    };
    const element = e => voices[e] || voices.fire;

    function on(e, match) {
        if (!ready()) return;
        const f = e.who !== undefined ? match.fighters[e.who] : null;
        const sounds = {
            jump: () => tone(300, 620, 0.12, 'sine', 0.06),
            dodge: () => hiss(0.18, 500, 2200, 0.12),
            land: () => tone(180, 80, 0.12, 'sine', e.hard ? 0.2 : 0.08),
            cast: () => { if (e.key === 'ultimate') { tone(110, 880, 0.8, 'sawtooth', 0.07); tone(165, 1320, 0.8, 'triangle', 0.06); } else if (e.kind === 'melee') hiss(0.09, 900, 2400, 0.07); },
            release: () => { if (e.kind === 'burst' || e.kind === 'wave' || e.kind === 'overdrive' || e.kind === 'zone') { element(e.element)(); hiss(0.9, 2500, 80, 0.4); tone(120, 40, 0.9, 'sine', 0.25); } else if (e.kind !== 'melee' && e.kind !== 'grab') element(e.element)(); },
            hit: () => { tone(e.big ? 150 : 240, 60, e.big ? 0.22 : 0.11, 'triangle', e.big ? 0.22 : 0.14); hiss(0.08, 1800, 600, 0.1); element(e.element)(); },
            blocked: () => tone(520, 420, 0.08, 'square', 0.05),
            parry: () => { tone(1320, 1760, 0.2, 'sine', 0.1); tone(1980, 2640, 0.25, 'sine', 0.07, 0.04); },
            guardbreak: () => hiss(0.4, 4000, 300, 0.25),
            guard: () => tone(380, 460, 0.07, 'sine', 0.04),
            crate: () => hiss(0.25, 700, 150, 0.3),
            thud: () => tone(130, 70, 0.1, 'sine', 0.12),
            pad: () => tone(260, 1040, 0.35, 'sine', 0.09),
            strike: () => { element(e.element)(); hiss(0.3, 3000, 500, 0.14); },
            zap: () => voices.volt(),
            blink: () => { element(e.element)(); tone(1200, 300, 0.12, 'sine', 0.05); },
            absorb: () => tone(880, 700, 0.12, 'triangle', 0.07),
            ringout: () => { hiss(0.7, 1200, 80, 0.35); tone(300, 60, 0.6, 'sine', 0.12); },
            denied: () => { if (f && f.i === 0) tone(170, 140, 0.09, 'square', 0.03); },
            ko: () => [523, 415, 330, 262].forEach((n, i) => tone(n, n, 0.35, 'triangle', 0.09, i * 0.16)),
            victory: () => [523, 659, 784, 1047, 1319].forEach((n, i) => tone(n, n, 0.45, 'triangle', 0.08, i * 0.11)),
        };
        if (sounds[e.type]) sounds[e.type]();
    }

    // A small drum and bass loop that quickens when someone is close to losing
    function music(match, running) {
        if (!running || !settings.music || !ready()) return;
        if (nextBeat < ac.currentTime) nextBeat = ac.currentTime + 0.05;
        const low = Math.min(...match.fighters.map(f => f.hp)) < 35;
        const step = low ? 0.19 : 0.235;
        const bass = [110, 110, 0, 110, 131, 0, 98, 0, 110, 110, 0, 110, 147, 0, 131, 98];
        while (nextBeat < ac.currentTime + 0.25) {
            const at = nextBeat - ac.currentTime, i = beat++ % 16;
            if (bass[i]) tone(bass[i], bass[i] * 0.98, step * 0.9, 'triangle', 0.055, at);
            if (i % 4 === 0) tone(130, 45, 0.14, 'sine', 0.11, at);
            if (i % 4 === 2) hiss(0.07, 5000, 3500, 0.045, at);
            if (low && i % 2 === 1) tone(bass[(i + 3) % 16] * 4 || 440, 440, 0.1, 'sine', 0.025, at);
            nextBeat += step;
        }
    }

    return { on, music, stop() { if (ac) ac.suspend(); } };
}
