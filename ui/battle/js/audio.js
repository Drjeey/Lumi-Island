// Every sound is synthesised here: no files. Hits are layered (a low thump, a body, a sharp click and the
// element's own voice) and each one is pitched a little differently, so repeats don't sound mechanical.
export function createAudio(settings) {
    let ac = null, master = null, noise = null, beat = 0, nextBeat = 0;

    function ready() {
        if (!settings.audio) return false;
        if (!ac) {
            ac = new (window.AudioContext || window.webkitAudioContext)();
            // A compressor lets hits be loud without clipping when many land at once
            const squeeze = ac.createDynamicsCompressor();
            squeeze.threshold.value = -16; squeeze.ratio.value = 6; squeeze.attack.value = 0.003; squeeze.release.value = 0.18;
            squeeze.connect(ac.destination);
            master = ac.createGain(); master.connect(squeeze);
            noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
            const d = noise.getChannelData(0);
            for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        }
        if (ac.state === 'suspended' && ac.resume) Promise.resolve(ac.resume()).catch(() => {});
        master.gain.value = settings.volume * 2.2;  // the compressor catches the peaks
        return true;
    }
    function tone(from, to, length, type = 'sine', volume = 0.1, at = 0) {
        const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
        o.type = type;
        o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + length);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(volume, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + length);
        o.connect(g); g.connect(master); o.start(t); o.stop(t + length + 0.02);
    }
    function hiss(length, from, to, volume = 0.1, at = 0, kind = 'bandpass', swell = 0.004) {
        const t = ac.currentTime + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
        s.buffer = noise; f.type = kind; f.Q.value = 0.9;
        f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + length);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(volume, t + swell); g.gain.exponentialRampToValueAtTime(0.0001, t + length);
        s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random() * 0.5); s.stop(t + length + 0.02);
    }
    const vary = () => 0.9 + Math.random() * 0.2;

    // The blow itself. weight 1 is a jab; 2 is a finisher. rise lifts the pitch as a combo grows
    function punch(weight, rise = 1) {
        const p = vary() * rise;
        hiss(0.025, 3200 * p, 2400, 0.3, 0, 'highpass');                       // the click of contact
        tone(170 * p, 45, 0.09 + 0.07 * weight, 'sine', 0.22 + 0.1 * weight);   // the thump underneath
        tone(330 * p, 110, 0.06, 'triangle', 0.1);                              // the body, heard on small speakers
        hiss(0.07 + 0.05 * weight, 900 * p, 220, 0.14 + 0.06 * weight);         // the smack
    }
    const boom = (size = 1, at = 0) => {
        tone(110, 28, 0.55 * size, 'sine', 0.4, at);
        hiss(0.6 * size, 1800, 60, 0.3, at, 'lowpass');
        hiss(0.05, 4000, 2500, 0.25, at, 'highpass');
    };
    // A swing: air rushing past, higher for quick moves, lower and longer for heavy ones
    const whoosh = (from, to, length, volume) => hiss(length, from * vary(), to, volume, 0, 'bandpass', length * 0.45);

    const voices = {
        fire: (v = 1) => { hiss(0.24, 1500, 260, 0.2 * v); for (let i = 0; i < 4; i++) hiss(0.018, 3000, 2000, 0.09 * v, 0.03 + Math.random() * 0.16, 'highpass'); },
        ice: (v = 1) => { [2100, 2790, 3520].forEach((n, i) => tone(n * vary(), n * 0.6, 0.16, 'triangle', 0.05 * v, i * 0.018)); hiss(0.09, 7000, 5000, 0.08 * v, 0, 'highpass'); },
        volt: (v = 1) => { tone(90, 1400, 0.08, 'sawtooth', 0.07 * v); for (let i = 0; i < 5; i++) hiss(0.022, 6500, 3000, 0.16 * v, i * 0.025 + Math.random() * 0.012); tone(1700, 200, 0.07, 'square', 0.03 * v, 0.05); },
        cosmic: (v = 1) => { tone(660, 1320, 0.3, 'sine', 0.06 * v); tone(990, 1980, 0.3, 'sine', 0.04 * v, 0.06); tone(120, 55, 0.32, 'sine', 0.14 * v); },
        nature: (v = 1) => { tone(520, 300, 0.09, 'triangle', 0.11 * v); tone(780, 500, 0.09, 'triangle', 0.08 * v, 0.06); hiss(0.14, 2600, 1200, 0.07 * v, 0.02); },
        light: (v = 1) => { [1320, 1760, 2640].forEach((n, i) => tone(n, n * 1.01, 0.28 - i * 0.05, 'sine', 0.05 * v, i * 0.035)); hiss(0.12, 6000, 9000, 0.05 * v, 0, 'highpass'); },
        void: (v = 1) => { tone(80, 420, 0.28, 'sine', 0.13 * v); tone(83, 431, 0.28, 'sine', 0.09 * v); hiss(0.25, 200, 900, 0.09 * v, 0, 'bandpass', 0.18); },
    };
    const element = (e, v) => (voices[e] || voices.fire)(v);

    function swing(key) {
        if (key === 'light') whoosh(700, 2600, 0.12, 0.16);
        else if (key === 'air') whoosh(600, 2200, 0.16, 0.16);
        else if (key === 'launcher') { whoosh(350, 3200, 0.22, 0.22); tone(220, 660, 0.18, 'triangle', 0.07); }
        else whoosh(260, 1400, 0.24, 0.26);  // heavy and smash
    }

    function on(e, match) {
        if (!ready()) return;
        const f = e.who !== undefined ? match.fighters[e.who] : null;
        const ember = f && f.def.element === 'fire';
        // Fire crackle: short sharp snaps scattered over a moment
        const crackle = (count, over, volume) => { for (let i = 0; i < count; i++) hiss(0.016, 3400 * vary(), 1800, volume, Math.random() * over, 'highpass'); };
        const sounds = {
            // The selection screen's performance, in three parts
            signature: () => {
                if (e.part === 'moment') tone(660 * vary(), 990, 0.12, 'sine', 0.06);
                if (e.part === 'surge') { tone(120, 700, 0.3, 'sawtooth', 0.05); hiss(0.35, 300, 3600, 0.1, 0, 'bandpass', 0.8); }
                if (e.part === 'burst') { element(e.element); boom(0.9); }
                if (e.part === 'pose') [392, 494, 587, 784].forEach((n, i) => tone(n, n, 0.5, 'triangle', 0.05, i * 0.05));
            },
            jump: () => { tone(300, 620, 0.12, 'sine', 0.07); whoosh(500, 1500, 0.12, 0.07); },
            dodge: () => whoosh(500, 2600, 0.2, 0.17),
            land: () => { tone(160, 60, 0.12, 'sine', e.hard ? 0.24 : 0.1); hiss(0.1, 600, 150, e.hard ? 0.18 : 0.07, 0, 'lowpass'); },
            cast: () => {
                if (e.over) { [262, 330, 392, 523].forEach((n, i) => tone(n, n * 2, 1.2, 'sawtooth', 0.035, i * 0.1)); boom(2); }
                if (e.key === 'ultimate' && ember) {  // the sun is raised, swells, then is squeezed to a point
                    tone(70, 210, 1.5, 'sawtooth', 0.06); tone(140, 420, 1.5, 'sine', 0.09); hiss(1.5, 200, 1400, 0.16, 0, 'lowpass', 1.2); crackle(26, 1.5, 0.05);
                    tone(600, 3200, 0.45, 'sine', 0.07, 1.65);
                }
                else if (e.key === 'ultimate') { tone(110, 880, 0.8, 'sawtooth', 0.07); tone(165, 1320, 0.8, 'triangle', 0.06); hiss(0.8, 200, 5000, 0.14, 0, 'bandpass', 0.7); }
                else if (e.key === 'heavy') tone(120, 240, 0.22, 'triangle', 0.05);
                else if (e.kind !== 'melee') tone(420, 840, 0.14, 'sine', 0.05);
            },
            release: () => {
                if (ember && e.kind === 'melee') { swing(e.key); crackle(4, 0.12, 0.07); hiss(0.18, 1100, 300, 0.09, 0.02); }
                else if (ember && e.kind === 'burst') {  // the blade lands: steel, thunder, then the floor sizzles
                    boom(2); tone(2200, 500, 0.5, 'triangle', 0.09); tone(3300, 900, 0.4, 'sine', 0.05); hiss(1.3, 3200, 120, 0.32); crackle(40, 1.2, 0.08);
                }
                else if (f && f.def.element === 'light' && e.kind === 'melee') { swing(e.key); tone(2600 * vary(), 1900, 0.16, 'triangle', 0.035); }  // the blade rings
                else if (f && f.def.element === 'light' && e.kind === 'spin') { [523, 659, 784, 1047].forEach((n, i) => tone(n, n, 1.1, 'sine', 0.07, i * 0.09)); boom(1.2); hiss(1.2, 900, 6000, 0.12, 0, 'bandpass', 0.8); }
                else if (e.kind === 'melee') swing(e.key);
                else if (e.kind === 'burst' || e.kind === 'wave' || e.kind === 'overdrive' || e.kind === 'zone') { element(e.element); boom(1.5); hiss(0.9, 2500, 80, 0.3); }
                else if (e.kind === 'grab') whoosh(400, 900, 0.1, 0.1);
                else { element(e.element); whoosh(800, 2400, 0.16, 0.12); }
            },
            hit: () => {
                const weight = e.finisher ? 2 : e.big ? 1.5 : e.damage < 3 ? 0.4 : 1;
                punch(weight, 1 + Math.min(0.6, (e.combo - 1) * 0.09));
                element(e.element, e.big ? 1 : 0.6);
                if (e.finisher) boom(0.8);
                if (e.combo > 2) tone(520 * (1 + e.combo * 0.12), 520 * (1 + e.combo * 0.12), 0.09, 'square', 0.035, 0.03);  // the counter climbs
            },
            slam: () => { boom(1.2); element(e.element); },
            blocked: () => { tone(520 * vary(), 380, 0.09, 'square', 0.07); hiss(0.05, 2400, 1600, 0.16); },
            parry: () => { [1320, 1980, 2640].forEach((n, i) => tone(n, n * 1.25, 0.3, 'sine', 0.09, i * 0.025)); hiss(0.04, 6000, 4000, 0.2, 0, 'highpass'); },
            guardbreak: () => { hiss(0.45, 5000, 250, 0.3); tone(400, 60, 0.4, 'sawtooth', 0.1); },
            guard: () => tone(380, 460, 0.07, 'sine', 0.05),
            crate: () => { hiss(0.28, 900, 140, 0.34); tone(200, 70, 0.1, 'triangle', 0.14); },
            thud: () => tone(130, 70, 0.1, 'sine', 0.14),
            pad: () => tone(260, 1040, 0.35, 'sine', 0.1),
            strike: () => { element(e.element); boom(0.6); },
            burst: () => { punch(0.6); element(e.element, 0.6); },
            zap: () => voices.volt(1),
            blink: () => { element(e.element); whoosh(3000, 500, 0.16, 0.18); },
            absorb: () => tone(880, 700, 0.14, 'triangle', 0.09),
            finisher: () => { boom(1.7); element(e.element, 1); [392, 523, 659, 988].forEach((n, i) => tone(n, n, 0.6, 'triangle', 0.08, i * 0.07)); hiss(0.7, 5000, 600, 0.12, 0, 'bandpass', 0.8); },
            uproot: () => { hiss(0.35, 1400, 120, 0.3, 0, 'lowpass'); tone(180, 60, 0.25, 'sawtooth', 0.09); },
            overload: () => { voices.volt(1); tone(1900, 200, 0.35, 'square', 0.05); },
            nightfall: () => tone(150, 55, 0.4, 'sine', 0.16),
            shatter: () => { for (let i = 0; i < 6; i++) tone(1800 + Math.random() * 2600, 900, 0.12, 'triangle', 0.05, i * 0.022); },
            conduct: () => voices.volt(1),
            recover: () => tone(500, 900, 0.14, 'sine', 0.07),
            ringout: () => { hiss(0.7, 1200, 80, 0.38); tone(300, 60, 0.6, 'sine', 0.14); },
            denied: () => { if (f && f.i === 0) tone(170, 140, 0.09, 'square', 0.035); },
            ko: () => { punch(2); boom(2); [523, 415, 330, 262].forEach((n, i) => tone(n, n, 0.35, 'triangle', 0.1, 0.5 + i * 0.16)); },
            victory: () => [523, 659, 784, 1047, 1319].forEach((n, i) => tone(n, n, 0.45, 'triangle', 0.09, i * 0.11)),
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
            if (bass[i]) tone(bass[i], bass[i] * 0.98, step * 0.9, 'triangle', 0.05, at);
            if (i % 4 === 0) tone(130, 45, 0.14, 'sine', 0.09, at);
            if (i % 4 === 2) hiss(0.07, 5000, 3500, 0.035, at);
            if (low && i % 2 === 1) tone(bass[(i + 3) % 16] * 4 || 440, 440, 0.1, 'sine', 0.022, at);
            nextBeat += step;
        }
    }

    // Menu taps
    const ui = () => { if (ready()) { tone(660, 990, 0.07, 'sine', 0.07); } };

    // Phones only let sound start from a touch
    return { on, music, ui, unlock: ready, stop() { if (ac) ac.suspend(); } };
}
