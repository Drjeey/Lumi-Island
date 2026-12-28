// Every sound is synthesised: no files. Off until you turn it on, as in Lumi's other worlds.
// Everything but the menu runs through one filter that closes when the camera goes under water.
export function createAudio(settings) {
    let ac = null, out = null, world = null, sea = null, seaGain = null, deep = null, deepGain = null, music = null, noise = null, nextNote = 0, note = 0, nextSnap = 0;
    function ready() {
        if (!settings.sound) return false;
        if (!ac) {
            ac = new (window.AudioContext || window.webkitAudioContext)();
            out = ac.createGain(); out.connect(ac.destination);
            world = ac.createBiquadFilter(); world.type = 'lowpass'; world.frequency.value = 16000; world.connect(out);
            noise = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate);
            const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
            const bed = (type, freq, q) => { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(out); s.start(); return [f, g]; };
            [sea, seaGain] = bed('lowpass', 900, 0.4);
            [deep, deepGain] = bed('lowpass', 170, 1.2);
            // music goes round in a soft echo
            music = ac.createGain(); music.gain.value = 0.5;
            const echo = ac.createDelay(2), back = ac.createGain(), damp = ac.createBiquadFilter();
            echo.delayTime.value = 0.46; back.gain.value = 0.42; damp.type = 'lowpass'; damp.frequency.value = 1800;
            music.connect(world); music.connect(echo); echo.connect(damp); damp.connect(back); back.connect(echo); damp.connect(world);
        }
        if (ac.state === 'suspended') ac.resume();
        out.gain.value = settings.volume;
        return true;
    }
    function tone(from, to, length, volume, at = 0, type = 'sine', into = world) {
        const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
        o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + length);
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(volume, t + Math.min(0.03, length * 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, t + length);
        o.connect(g); g.connect(into); o.start(t); o.stop(t + length + 0.05);
    }
    function wash(length, from, to, volume, at = 0) {
        const t = ac.currentTime + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
        s.buffer = noise; f.type = 'bandpass'; f.Q.value = 0.7; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + length);
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(volume, t + length * 0.12); g.gain.exponentialRampToValueAtTime(0.0001, t + length);
        s.connect(f); f.connect(g); g.connect(world); s.start(t, Math.random() * 2); s.stop(t + length + 0.05);
    }
    const blub = (n, volume = 0.05) => { for (let i = 0; i < n; i++) { const f = 300 + Math.random() * 500; tone(f, f * 2.1, 0.09, volume, i * 0.055 + Math.random() * 0.05); } };
    const sounds = {
        splash: s => { wash(0.45 + s * 0.4, 1900, 320, 0.2 + s * 0.16); tone(190, 60, 0.25, 0.12 * s); blub(5); },
        plop: s => { wash(0.3, 2200, 700, 0.12 + s * 0.08); }, wade: s => wash(0.2, 2400, 1100, 0.05 + s * 0.05),
        dive: () => { wash(0.6, 1500, 220, 0.22); blub(8); }, surface: () => { wash(0.4, 500, 2600, 0.14); }, breach: s => { wash(0.7, 600, 3000, 0.2 + s * 0.1); },
        leap: () => wash(0.35, 900, 2400, 0.14), ashore: () => wash(0.3, 1800, 900, 0.08), burst: () => { wash(0.45, 300, 1300, 0.2); blub(6, 0.04); },
        jump: () => tone(300, 600, 0.12, 0.05), land: () => tone(170, 80, 0.1, 0.07), breath: () => blub(3, 0.035),
        stroke: () => wash(0.32, 420, 900, 0.045), take: () => tone(420, 640, 0.1, 0.06), throw: () => wash(0.2, 700, 1800, 0.08),
        collect: () => [659, 784, 988, 1319].forEach((f, i) => tone(f, f, 0.7, 0.07, i * 0.09, 'triangle')),
        finish: () => [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, f, 0.9, 0.07, i * 0.13, 'triangle')),
    };
    Object.assign(sounds, {
        wake: () => { wash(1.4, 500, 2400, 0.13); [392, 494, 587, 740, 880, 988].forEach((f, i) => tone(f, f, 1.5, 0.055, i * 0.12, 'triangle', music)); },
        heart: () => { [294, 370, 440, 587, 740, 880, 1175].forEach((f, i) => tone(f, f, 2.8, 0.06, i * 0.16, 'triangle', music)); tone(147, 147, 4, 0.1, 0, 'sine', music); },
        arrive: () => [294, 440, 587, 740].forEach((f, i) => tone(f, f, 3, 0.05, i * 0.28, 'sine', music)),
        chest: () => { tone(120, 90, 0.5, 0.08, 0, 'triangle'); [587, 740, 880, 1175, 1480].forEach((f, i) => tone(f, f, 1.2, 0.055, 0.5 + i * 0.1, 'triangle')); },
        hello: s => { const f = 520 + s * 45; tone(f, f * 1.4, 0.12, 0.05); tone(f * 1.2, f * 1.7, 0.16, 0.05, 0.15); }, turtle: () => { tone(210, 260, 0.4, 0.06); tone(260, 230, 0.5, 0.05, 0.35); },
        // Long and low, rising then falling away
        whale: () => { tone(110, 190, 2.6, 0.1, 0, 'sine', music); tone(190, 95, 3.4, 0.1, 2.4, 'sine', music); tone(220, 380, 1.6, 0.035, 1.4, 'sine', music); },
    });
    const VOICES = { pinch: [620, 'triangle', 0.075], marlow: [135, 'triangle', 0.17], fern: [860, 'sine', 0.1], oona: [330, 'triangle', 0.08] };
    Object.assign(sounds, {
        // A few soft syllables. who: a name from story.js
        voice: who => { const [f, type, gap] = VOICES[who] || [500 + (Number(String(who)[4]) || 0) * 45, 'sine', 0.09]; for (let i = 0; i < 5; i++) { const g = f * (0.88 + Math.random() * 0.34); tone(g, g * (i === 4 ? 1.25 : 0.94), gap * 0.95, 0.05, i * gap, type); } },
        chime: f => { tone(f, f, 1.7, 0.1, 0, 'sine'); tone(f * 2.76, f * 2.76, 0.8, 0.025); tone(f / 2, f / 2, 1.3, 0.04); }, wrong: () => { tone(220, 185, 0.35, 0.06, 0, 'triangle'); tone(185, 165, 0.45, 0.05, 0.16, 'triangle'); },
        slab: () => { wash(2.8, 160, 90, 0.34); tone(62, 44, 2.8, 0.14, 0, 'triangle'); [392, 494, 587, 784, 988].forEach((f, i) => tone(f, f, 2, 0.05, 1 + i * 0.13, 'triangle', music)); },
        dig: () => { wash(0.8, 900, 300, 0.2); [440, 554, 659, 880, 1109].forEach((f, i) => tone(f, f, 1.3, 0.06, 0.45 + i * 0.1, 'triangle')); },
        giggle: () => { for (let i = 0; i < 6; i++) { const f = 980 + (i % 2) * 230 - i * 35; tone(f, f * 1.18, 0.075, 0.04, i * 0.085); } },
        whistle: () => { tone(900, 1500, 0.22, 0.06); tone(1500, 1150, 0.4, 0.06, 0.22); }, page: () => wash(0.18, 1800, 3200, 0.05), errand: () => [587, 784, 988].forEach((f, i) => tone(f, f, 0.6, 0.06, i * 0.1, 'triangle')),
    });
    VOICES.pip = [540, 'triangle', 0.085]; VOICES.bram = [98, 'triangle', 0.16]; VOICES.orin = [245, 'triangle', 0.1]; VOICES.sela = [1040, 'sine', 0.13]; VOICES.page = [196, 'sine', 0.2];
    Object.assign(sounds, {
        board: () => { tone(200, 130, 0.14, 0.09, 0, 'triangle'); tone(150, 110, 0.16, 0.07, 0.12, 'triangle'); }, bump: s => { tone(110, 60, 0.3, 0.12 * s, 0, 'triangle'); wash(0.25, 600, 200, 0.08 * s); },
        rope: () => { wash(0.25, 900, 500, 0.07); tone(330, 392, 0.2, 0.05, 0.1, 'triangle'); }, hatch: () => { wash(0.5, 1800, 300, 0.14); blub(7); tone(392, 523, 0.3, 0.05, 0.25, 'triangle'); },
        limit: () => { tone(160, 120, 0.7, 0.07, 0, 'sawtooth'); tone(330, 330, 0.16, 0.05, 0.1); tone(330, 330, 0.16, 0.05, 0.4); }, grab: () => { tone(150, 150, 0.2, 0.08, 0, 'triangle'); [523, 659, 880].forEach((f, i) => tone(f, f, 0.6, 0.06, 0.12 + i * 0.09, 'triangle')); },
        // s: how near, 0 to 1
        ping: s => tone(700 + s * 700, 700 + s * 700, 0.09, 0.035 + s * 0.03), motor: s => (s ? tone(120, 300, 0.4, 0.05, 0, 'triangle') : tone(300, 110, 0.4, 0.05, 0, 'triangle')), sonar: () => tone(880, 860, 1.6, 0.025, 0, 'sine', music),
    });
    Object.assign(sounds, {
        turn: () => { wash(0.9, 260, 120, 0.22); tone(74, 58, 0.9, 0.1, 0, 'triangle'); }, seen: () => [440, 659].forEach((f, i) => tone(f, f, 1.4, 0.06, 0.5 + i * 0.12, 'sine', music)),
        gears: () => { wash(3.2, 140, 80, 0.36); tone(55, 41, 3.2, 0.15, 0, 'triangle'); [220, 330, 440, 554, 659, 880].forEach((f, i) => tone(f, f, 2.6, 0.05, 1.2 + i * 0.16, 'triangle', music)); },
        shove: s => { wash(0.6, 300, 700, 0.14); for (let i = 0; i < 3; i++) tone(180 + s * 90, 120, 0.09, 0.07, i * (0.2 - s * 0.08), 'triangle'); },
        mill: () => { for (let i = 0; i < 7; i++) tone(210 + i * 34, 160, 0.09, 0.06, i * 0.12, 'triangle'); [440, 554, 659, 880].forEach((f, i) => tone(f, f, 1.8, 0.06, 0.8 + i * 0.12, 'triangle', music)); },
        atlantis: () => [220, 330, 415, 554].forEach((f, i) => { tone(f, f, 3.8, 0.05, i * 0.36, 'sine', music); tone(f * 2.76, f * 2.76, 1.1, 0.012, i * 0.36, 'sine', music); }),
        globe: () => { [220, 277, 330, 440, 554, 659, 880, 1109, 1319].forEach((f, i) => tone(f, f, 3.4, 0.05, i * 0.18, 'triangle', music)); tone(110, 110, 5, 0.12, 0, 'sine', music); wash(4, 200, 1800, 0.12); },
    });
    VOICES.wick = [720, 'sine', 0.07]; VOICES.vesper = [470, 'sine', 0.13];
    Object.assign(sounds, {
        caves: () => [233, 349, 466, 622, 932].forEach((f, i) => { tone(f, f, 4.2, 0.045, i * 0.34, 'sine', music); tone(f * 4.02, f * 4.02, 0.9, 0.008, i * 0.34, 'sine', music); }),
        mirror: () => { tone(520, 610, 0.35, 0.05, 0, 'triangle'); wash(0.4, 1400, 2300, 0.05); }, ray: () => [932, 1244, 1865].forEach((f, i) => tone(f, f, 1.5, 0.045, 0.12 + i * 0.09, 'sine', music)),
        melt: () => { wash(2, 900, 3600, 0.12); for (let i = 0; i < 14; i++) { const f = 700 + Math.random() * 1500; tone(f, f * 1.02, 0.7, 0.035, i * 0.08, 'triangle', music); } [349, 466, 587, 698, 932].forEach((f, i) => tone(f, f, 2.2, 0.05, 0.8 + i * 0.14, 'triangle', music)); },
        sing: () => { tone(87, 87, 6.5, 0.14, 0, 'sine', music); tone(117, 116, 6, 0.09, 0.4, 'sine', music); [233, 311, 349, 466, 622, 698, 932, 1244].forEach((f, i) => { tone(f, f, 4.6, 0.05, 0.6 + i * 0.22, 'sine', music); tone(f * 2.01, f * 2.01, 2, 0.012, 0.6 + i * 0.22, 'sine', music); }); wash(4, 160, 60, 0.2, 2.2); },
        gem: () => [1244, 1397, 1865, 2489].forEach((f, i) => tone(f, f, 1.5, 0.04, i * 0.1, 'sine', music)), prism: () => [523, 587, 659, 784, 880, 1047, 1175, 1319].forEach((f, i) => tone(f, f, 1.4, 0.05, i * 0.08, 'triangle', music)),
        drip: s => { const f = 900 + Math.random() * 900; tone(f, f * 1.7, 0.07, 0.03 * s, 0, 'sine', music); tone(f * 0.8, f * 1.3, 0.05, 0.012 * s, 0.3, 'sine', music); },
    });
    VOICES.juno = [610, 'triangle', 0.07]; VOICES.kelo = [780, 'square', 0.055]; VOICES.bo = [150, 'sine', 0.2];
    Object.assign(sounds, {
        tropics: () => { [349, 440, 523, 698, 880].forEach((f, i) => tone(f, f, 1.6, 0.055, i * 0.13, 'triangle', music)); wash(2.6, 500, 1500, 0.1); },
        cast: () => { wash(0.35, 900, 2600, 0.06); tone(880, 420, 0.3, 0.02); }, float: () => { tone(520, 880, 0.09, 0.05); wash(0.18, 2200, 900, 0.05); }, nibble: () => { tone(620, 760, 0.06, 0.05); tone(620, 760, 0.06, 0.05, 0.12); },
        bite: () => { tone(330, 880, 0.2, 0.08, 0, 'triangle'); wash(0.3, 1600, 600, 0.1); blub(4); }, fish: () => { wash(0.4, 900, 2800, 0.12); [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.6, 0.06, 0.45 + i * 0.08, 'triangle')); }, home: () => { wash(0.35, 2000, 500, 0.1); tone(880, 440, 0.3, 0.04); },
        roll: () => { wash(1.3, 260, 110, 0.26); for (let i = 0; i < 4; i++) tone(120 - i * 8, 70, 0.16, 0.1, i * 0.26, 'triangle'); wash(1.4, 500, 1900, 0.08, 0.7); },
        falls: () => { wash(3.6, 260, 1500, 0.24); [349, 440, 523, 698, 880, 1047].forEach((f, i) => tone(f, f, 2.4, 0.055, 0.5 + i * 0.13, 'triangle', music)); },
        evening: () => [349, 440, 523, 587, 698, 880, 1047, 1175].forEach((f, i) => tone(f, f, 2.2, 0.05, i * 0.17, 'triangle', music)),
        // the birds of the islands: a chatter in the trees, or a gull far out
        bird: s => { if (Math.random() < 0.3) { for (let i = 0; i < 3; i++) tone(1250 - i * 60, 820, 0.22, 0.018 * s, i * 0.27, 'triangle', music); return; } const f = 1900 + Math.random() * 1500; for (let i = 0; i < 2 + Math.random() * 4; i++) tone(f * (0.9 + Math.random() * 0.25), f * (1.05 + Math.random() * 0.3), 0.07, 0.02 * s, i * 0.11, 'sine', music); },
        clicks: s => { for (let i = 0; i < 7; i++) tone(2300 + i * 120, 2600, 0.025, 0.014 * s, i * 0.05); tone(1400, 2500, 0.3, 0.02 * s, 0.45); },
    });
    Object.assign(sounds, {
        thunder: () => { wash(3.6, 190, 50, 0.34); wash(2.2, 120, 45, 0.26, 0.5); tone(58, 34, 3, 0.12, 0.1, 'triangle'); },
    });
    Object.assign(VOICES, { nell: [300, 'sine', 0.12], odo: [130, 'triangle', 0.17], captain: [420, 'triangle', 0.075], isla: [560, 'sine', 0.11], nim: [690, 'square', 0.05], alba: [500, 'triangle', 0.11] });
    const bells = (list, long, loud, gap = 0.14, kind = 'sine', from = 0) => list.forEach((f, i) => tone(f, f, long, loud, from + i * gap, kind, music));
    Object.assign(sounds, {
        abyss: () => { tone(65, 65, 6, 0.13, 0, 'sine', music); bells([196, 294, 392, 587], 4.5, 0.045, 0.6); }, forgotten: () => { bells([220, 262, 330, 247], 4.4, 0.045, 0.55, 'triangle'); tone(110, 107, 5, 0.08, 0.2, 'sine', music); }, skywater: () => { bells([392, 494, 587, 740, 988, 1175], 2.6, 0.045, 0.12, 'triangle'); wash(3, 700, 3000, 0.07); },
        // the three notes of the listeners: each post hums one of them
        hum: i => { const f = [147, 196, 220][i] || 196; tone(f, f, 2.4, 0.13); tone(f * 1.5, f * 1.5, 1.8, 0.03, 0.1); }, song: () => { [[147, 0], [196, 0.9], [220, 1.8], [294, 2.9], [440, 3.2], [392, 4], [587, 4.6]].forEach(([f, t]) => { tone(f, f, 3.6, 0.09, t, 'sine', music); tone(f * 2, f * 2, 2.4, 0.02, t + 0.06, 'triangle', music); }); },
        bloom: i => { wash(1.6, 300, 1700, 0.12); bells([262, 330, 392, 494, 587, 784].map(f => f * (1 + (i || 0) * 0.06)), 2.2, 0.055, 0.11, 'triangle', 0.15); }, plate: down => { tone(down ? 98 : 120, down ? 73 : 150, 0.5, 0.13, 0, 'triangle'); wash(0.5, 300, 140, 0.14); if (down) tone(440, 440, 1.6, 0.04, 0.25, 'sine', music); },
        cloudbell: i => { const f = [523, 659, 784][i] || 587; tone(f, f, 3.4, 0.09); tone(f * 2.01, f * 2.01, 2.2, 0.035); tone(f * 2.76, f * 2.76, 1.2, 0.02); tone(f / 2, f / 2, 2.8, 0.05); }, rainfall: () => { wash(5, 900, 4200, 0.17); wash(4, 260, 900, 0.16, 0.6); bells([392, 494, 587, 740, 784, 988, 1175], 2.8, 0.05, 0.2, 'triangle', 0.4); },
        shipbell: f => { for (const k of [0, 0.42]) { tone(f, f, 2.6, 0.1, k); tone(f * 2.4, f * 2.4, 1.3, 0.035, k); tone(f * 3.9, f * 3.9, 0.6, 0.014, k); } }, lamp: on => (on ? bells([330, 494, 659], 1.3, 0.05, 0.07, 'triangle') : tone(330, 220, 0.6, 0.05, 0, 'triangle')),
        wander: () => { tone(73, 98, 4.2, 0.17); tone(110, 165, 3.8, 0.08, 0.7); tone(196, 147, 3, 0.05, 2.2); wash(4, 90, 260, 0.2); }, spring: () => { tone(180, 720, 0.28, 0.1, 0, 'triangle'); tone(360, 1080, 0.22, 0.03, 0.05); }, bubble: () => { tone(420, 1100, 0.16, 0.07); blub(5); },
    });
    Object.assign(sounds, {
        count: go => tone(go ? 988 : 494, go ? 988 : 494, go ? 0.7 : 0.2, 0.09, 0, 'triangle'), hoop: n => { const f = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760][Math.min(9, n - 1)]; tone(f, f, 0.5, 0.08, 0, 'triangle'); tone(f * 1.5, f * 1.5, 0.4, 0.04, 0.07); },
        cheer: () => { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, f, 0.7, 0.07, i * 0.1, 'triangle')); wash(1.6, 1200, 3800, 0.08, 0.5); }, dial: () => { for (let i = 0; i < 9; i++) tone(700 + i * 60, 640 + i * 60, 0.05, 0.035, i * 0.1, 'triangle'); bells([392, 494, 587, 784], 1.8, 0.05, 0.16, 'triangle', 0.5); },
        sense: n => { tone(392, 784, 1.4, 0.07); tone(588, 1176, 1.6, 0.035, 0.1); for (let i = 0; i < Math.min(6, n); i++) tone(1175 + i * 90, 1175 + i * 90, 0.7, 0.03, 0.5 + i * 0.16); }, pulse: () => { wash(0.7, 260, 1500, 0.16); tone(147, 294, 0.5, 0.12, 0, 'triangle'); }, door: k => { wash(k === 2 ? 1.5 : 0.8, k ? 400 : 1600, k ? 2200 : 300, 0.14); bells(k ? [294, 440, 587, 880] : [587, 440, 294], 1.4, 0.05, 0.08, 'triangle'); },
        friend: i => { const f = [1050, 720, 1240, 880, 980][i] || 900; tone(f, f * 1.35, 0.1, 0.05); tone(f * 1.2, f * 1.6, 0.13, 0.05, 0.14); }, shutter: () => { tone(1900, 900, 0.05, 0.08, 0, 'triangle'); wash(0.12, 3000, 1200, 0.1); tone(1300, 700, 0.06, 0.06, 0.11, 'triangle'); },
    });
    sounds.star = () => [1568, 2093, 2637].forEach((f, i) => tone(f, f * 0.94, 1.1, 0.014, i * 0.12, 'sine', music));
    let pour_ = null, nextCricket = 0;
    const GLOOM = [147, 175, 196, 220, 294, 349, 392, 440], MIST = [220, 247, 262, 330, 392, 440, 494, 659], ALOFT = [392, 440, 494, 587, 740, 784, 880, 988];
    let nextBird = 0; const SUNNY = [349, 392, 440, 523, 587, 698, 784];  // light and plucked, for the islands
    let hum = null, fall = null, nextDrip = 0;
    const HILL = [233, 262, 311, 349, 466, 523, 622, 698];  // glassy and slow, for the caves
    const OLD = [220, 247, 277, 330, 415, 440, 554, 659];  // slow bells for the drowned city
    const KINGDOM = [294, 330, 370, 440, 494, 587, 659, 740];
    const SHORE = [262, 330, 392, 440, 523, 587, 659], DEEP = [196, 233, 294, 349, 392, 466, 587];
    return {
        unlock: ready,
        play(name, size = 1) { if (ready() && sounds[name]) sounds[name](size); },
        // near: 0 far inland to 1 at the water's edge. depth in metres
        update(t, under, near, depth, reef = 0, city = 0, cave = 0, pour = 0, isle = 0, lost = 0, abyss = 0, sky = 0) {
            if (!ready()) return;
            const now = ac.currentTime, swell = 0.6 + 0.4 * Math.sin(t * 0.55);
            world.frequency.setTargetAtTime(under ? Math.max(500, 1500 - depth * 60) : 16000, now, 0.09);
            sea.frequency.setTargetAtTime(under ? 240 : 700 + swell * 900, now, 0.1);
            seaGain.gain.setTargetAtTime(under ? 0.05 : (0.03 + near * 0.09) * swell * (1 - cave * 0.85), now, 0.15);
            deepGain.gain.setTargetAtTime(under ? 0.3 : 0, now, 0.2);
            // A living reef crackles, like a small fire far away
            if (under && now > nextSnap) { nextSnap = now + 0.04 + Math.random() * (0.5 - reef * 0.34) + cave * 1.5; const f = 1500 + Math.random() * 2600; tone(f, f * 0.6, 0.012 + Math.random() * 0.012, 0.012 + reef * 0.02, 0, 'triangle', out); }
            // the falling water: louder as you come near. And drops from the roof, somewhere in the dark
            if (!fall && pour > 0.01) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.5; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(world); s.start(); fall = g; }
            if (fall) fall.gain.setTargetAtTime(pour * (under ? 0.05 : 0.11), now, 0.3);
            if (cave > 0.5 && now > nextDrip) { nextDrip = now + 0.9 + Math.random() * 3.4; sounds.drip(under ? 0.7 : 1.3); }
            if (isle > 0.5 && !under && now > nextBird) { nextBird = now + 1.2 + Math.random() * 4.5; sounds.bird(0.6 + Math.random() * 0.7); }
            if (!settings.music) return;
            if (nextNote < now) nextNote = now + 0.1;
            while (nextNote < now + 0.4) {  // slow and sparse; lower and slower with depth
                const hill = cave > 0.5, old = under && city > 0.5, kingdom = under && reef > 0.5 && !old, sun = isle > 0.5, fog = under && lost > 0.5, gloom = under && abyss > 0.5, high = sky > 0.5, scale = high ? ALOFT : gloom ? GLOOM : fog ? MIST : sun ? SUNNY : hill ? HILL : old ? OLD : kingdom ? KINGDOM : under ? DEEP : SHORE, i = note++, at = nextNote - now, down = under && !kingdom && !old && !hill && !sun && !fog && !gloom && !high && depth > 6 ? 0.5 : 1;
                const pick = scale[(i * 3 + Math.floor(i / 5) * 2) % scale.length] * down;
                if (sun) { tone(pick, pick, 0.75, 0.055, at, 'triangle', music); if (i % 3 !== 1) tone(pick * 1.5, pick * 1.5, 0.5, 0.022, at + 0.21, 'triangle', music); if (i % 8 === 0) [1, 1.26, 1.5].forEach((k, n) => tone(174.6 * k, 174.6 * k, 1.3, 0.035, at + n * 0.045, 'triangle', music)); }
                else if (high) { tone(pick, pick, 1.5, 0.045, at, 'triangle', music); tone(pick * 1.5, pick * 1.5, 1.2, 0.016, at + 0.26, 'sine', music); if (i % 8 === 0) [1, 1.25, 1.5, 1.875].forEach((k, n) => tone(196 * k, 196 * k, 3.4, 0.022, at + n * 0.07, 'sine', music)); }
                else if (gloom) { tone(pick, pick * 0.995, 4.6, 0.055, at, 'sine', music); if (i % 5 === 0) [147, 196, 220].forEach((f, n) => tone(f * 2, f * 2, 2.6, 0.022, at + 0.7 + n * 0.5, 'sine', music)); }
                else if (fog) { tone(pick, pick, 3.2, 0.045, at, 'triangle', music); if (i % 6 === 2) tone(110, 104, 2.6, 0.03, at + 0.4, 'triangle', music); }
                else tone(pick, pick, under ? 3 : 1.8, 0.05, at, 'sine', music);
                if (i % 4 === 0) tone(scale[0] / 2, scale[0] / 2, 4.5, 0.055, at, 'triangle', music);
                if (kingdom && i % 2) tone(scale[(i * 5) % 8], scale[(i * 5) % 8], 0.9, 0.028, at + 0.32, 'triangle', music);  // a lilt for the village
                if (old && i % 3 === 0) { tone(pick * 2.76, pick * 2.76, 1, 0.01, at, 'sine', music); tone(pick * 1.5, pick * 1.5, 4, 0.02, at + 0.5, 'sine', music); }
                if (i % 7 === 3) tone(pick * 2, pick * 2, 1.6, 0.018, at + 0.2, 'sine', music);
                if (hill && i % 2) { const f = scale[(i * 5) % 8] * 4; tone(f, f, 1.7, 0.009, at + 0.4, 'sine', music); }
                nextNote += high ? 0.52 : gloom ? 1.4 : fog ? 1.1 : sun ? 0.42 : hill ? 1.02 : old ? 1.15 : kingdom ? 0.64 : under ? 0.92 : 0.62;
            }
        },
        // The rain on the water, and crickets on the shore at night
        weather(rain, night, under, roof, land) {
            if (!ac || !settings.sound) return; const now = ac.currentTime;
            if (!pour_ && rain > 0.03) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; f.type = 'highpass'; f.frequency.value = 1500; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(world); s.start(); pour_ = { f, g }; }
            if (pour_) { pour_.g.gain.setTargetAtTime(rain * (under ? 0.05 : 0.075) * (1 - roof), now, 0.6); pour_.f.frequency.setTargetAtTime(under ? 500 : 1500, now, 0.3); }
            if (night > 0.6 && land && !under && now > nextCricket) { nextCricket = now + 0.7 + Math.random() * 1.9; const f = 3300 + Math.random() * 900; for (let i = 0; i < 4; i++) tone(f, f, 0.03, 0.007, i * 0.055, 'sine', music); }
        },
        // Bubble's motor: a low hum that rises with her speed. power: 0 is off
        motor(power, speed) {
            if (!ac || !settings.sound) return;
            if (!hum && power) { const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = 55; f.type = 'lowpass'; f.frequency.value = 320; g.gain.value = 0; o.connect(f); f.connect(g); g.connect(out); o.start(); hum = { o, g }; }
            if (hum) { hum.o.frequency.setTargetAtTime(52 + speed * 5, ac.currentTime, 0.25); hum.g.gain.setTargetAtTime(power * (0.03 + speed * 0.005), ac.currentTime, 0.2); }
        },
        stop() { if (ac) ac.suspend(); },
    };
}
