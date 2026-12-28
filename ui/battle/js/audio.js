// Every sound is synthesised here: no files. Hits are layered (a low thump, a body, a sharp click and the
// element's own voice) and each one is pitched a little differently, so repeats don't sound mechanical.
export function createAudio(settings) {
    let ac = null, noise = null, beat = 0, nextBeat = 0;
    // One channel each for effects, music and the place, so each has its own volume. out is where sounds go now
    let muffle = null, fx = null, tunes = null, air = null, out = null, blow = null, blowTone = null, howl = null;

    function ready() {
        if (!settings.audio && !settings.music) return false;
        if (!ac) {
            ac = new (window.AudioContext || window.webkitAudioContext)();
            // A compressor lets hits be loud without clipping when many land at once
            const squeeze = ac.createDynamicsCompressor();
            squeeze.threshold.value = -16; squeeze.ratio.value = 6; squeeze.attack.value = 0.003; squeeze.release.value = 0.18;
            squeeze.connect(ac.destination);
            // Everything passes through one filter, shut down while you are under the water
            muffle = ac.createBiquadFilter(); muffle.type = 'lowpass'; muffle.frequency.value = 20000; muffle.connect(squeeze);
            const under = () => { const g = ac.createGain(); g.connect(muffle); return g; };
            fx = under(); tunes = under(); air = under(); out = fx;
            noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
            const d = noise.getChannelData(0);
            for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        }
        if (ac.state === 'suspended' && ac.resume) Promise.resolve(ac.resume()).catch(() => {});
        // the compressor catches the peaks
        fx.gain.value = settings.audio ? settings.volume * 2.2 : 0;
        tunes.gain.value = settings.music ? settings.musicVolume * 2.2 : 0;
        air.gain.value = settings.audio ? settings.ambienceVolume * 1.6 : 0;
        return true;
    }
    function tone(from, to, length, type = 'sine', volume = 0.1, at = 0) {
        const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
        o.type = type;
        o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + length);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(volume, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + length);
        o.connect(g); g.connect(out); o.start(t); o.stop(t + length + 0.02);
    }
    function hiss(length, from, to, volume = 0.1, at = 0, kind = 'bandpass', swell = 0.004) {
        const t = ac.currentTime + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
        s.buffer = noise; f.type = kind; f.Q.value = 0.9;
        f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + length);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(volume, t + swell); g.gain.exponentialRampToValueAtTime(0.0001, t + length);
        s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * 0.5); s.stop(t + length + 0.02);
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
    // Creatures: grinding stone, a dragon's roar, and something wet and very low
    voices.stone = (v = 1) => { hiss(0.22, 700, 110, 0.3 * v, 0, 'lowpass'); tone(95 * vary(), 45, 0.2, 'triangle', 0.14 * v); for (let i = 0; i < 3; i++) hiss(0.02, 1900, 900, 0.1 * v, 0.02 + Math.random() * 0.12); };
    voices.drake = (v = 1) => { tone(150 * vary(), 70, 0.42, 'sawtooth', 0.08 * v); tone(226, 104, 0.36, 'square', 0.025 * v, 0.02); hiss(0.45, 900, 240, 0.18 * v, 0, 'bandpass', 0.7); };
    voices.abyss = (v = 1) => { tone(62, 190, 0.34, 'sine', 0.16 * v); tone(310 * vary(), 90, 0.3, 'sine', 0.05 * v, 0.05); hiss(0.3, 340, 90, 0.16 * v, 0.03, 'lowpass', 0.2); };
    const element = (e, v) => (voices[e === 'tide' ? 'ice' : e] || voices.fire)(v);

    function swing(key) {
        if (key === 'light') whoosh(700, 2600, 0.12, 0.16);
        else if (key === 'air') whoosh(600, 2200, 0.16, 0.16);
        else if (key === 'launcher') { whoosh(350, 3200, 0.22, 0.22); tone(220, 660, 0.18, 'triangle', 0.07); }
        else whoosh(260, 1400, 0.24, 0.26);  // heavy and smash
    }

    function on(e, match) {
        if (!ready()) return;
        // The selection screen's sounds come with no match
        const f = e.who !== undefined && match ? match.fighters[e.who] : null;
        const ember = f && f.def.element === 'fire';
        // Which boss this is, so each giant sounds like what it is made of
        const boss = match && match.boss && match.fighters[1].def.id;
        const splash = size => { hiss(0.5 * size, 2600, 200, 0.24, 0, 'lowpass', 0.03); for (let i = 0; i < 5; i++) tone(300 + Math.random() * 500, 900 + Math.random() * 600, 0.07, 'sine', 0.04, 0.05 + i * 0.05); };
        // Fire crackle: short sharp snaps scattered over a moment
        const crackle = (count, over, volume) => { for (let i = 0; i < count; i++) hiss(0.016, 3400 * vary(), 1800, volume, Math.random() * over, 'highpass'); };
        const sounds = {
            // The Warden's two warnings: a bright bell can be blocked, a low double horn must be dodged
            warn: () => {
                // Under the bell or the horns (which say block or dodge): stone grinding, or a long hiss
                if (boss === 'colossus') voices.stone(0.6);
                if (boss === 'serpent') hiss(0.8, 3800, 7500, 0.09, 0, 'highpass', 0.5);
                if (e.warn === 'block') { tone(1320, 1310, 0.35, 'sine', 0.12); tone(1980, 1970, 0.25, 'sine', 0.06); tone(660, 660, 0.2, 'triangle', 0.05); }
                else for (const at of [0, 0.16]) { tone(150, 138, 0.14, 'sawtooth', 0.13, at); tone(226, 208, 0.14, 'square', 0.05, at); }
                if (e.key === 'fall') hiss(0.9, 300, 2400, 0.07, 0.1, 'bandpass', 0.7); else hiss(0.5, 200, 900, 0.05, 0, 'lowpass', 0.3);
            },
            bossblow: () => {
                if (boss === 'colossus') { voices.stone(1.3); tone(48, 26, 0.9, 'sine', 0.3); }
                if (boss === 'serpent') { splash(1.2); tone(200 * vary(), 60, 0.4, 'sawtooth', 0.05); }
                if (e.key === 'swipe' || e.key === 'throw') { hiss(0.35, 500, 2800, 0.22, 0, 'bandpass', 0.06); tone(180, 90, 0.2, 'triangle', 0.08); }
                else if (e.key === 'charge' || e.key === 'leap') { hiss(0.6, 200, 1500, 0.22, 0, 'lowpass', 0.2); tone(80, 160, 0.4, 'sawtooth', 0.07); }
                else { tone(95 * vary(), 30, 0.55, 'sine', 0.34); hiss(0.45, 1800, 90, 0.3); }
            },
            rockfall: () => { if (boss === 'serpent') return splash(e.big ? 1.4 : 0.7); tone((e.big ? 70 : 110) * vary(), 30, e.big ? 0.8 : 0.35, 'sine', e.big ? 0.36 : 0.2); for (let i = 0; i < (e.big ? 6 : 3); i++) hiss(0.12, 1400 * vary(), 200, 0.14, i * 0.05); },
            stagger: () => { tone(520, 110, 0.9, 'sawtooth', 0.09); [784, 988, 1319].forEach((n, i) => tone(n, n, 0.5, 'sine', 0.07, 0.25 + i * 0.09)); },
            phase: () => { if (boss === 'colossus') { voices.stone(1.6); boom(2, 0.5); } if (boss === 'serpent') { splash(2); hiss(3, 200, 1600, 0.18, 0.2, 'lowpass', 2); } tone(58, 40, 2.4, 'sawtooth', 0.11); [196, 233, 294].forEach((n, i) => tone(n, n * 0.995, 1.8, 'triangle', 0.07, 0.3 + i * 0.35)); hiss(2.2, 120, 700, 0.2, 0, 'lowpass', 1.2); },
            sceneEnd: () => { tone(440, 880, 0.18, 'triangle', 0.08); tone(65, 40, 0.5, 'sine', 0.2); },
            // The selection screen's performance, in three parts
            signature: () => {
                if (e.part === 'moment') tone(660 * vary(), 990, 0.12, 'sine', 0.06);
                if (e.part === 'surge') { tone(120, 700, 0.3, 'sawtooth', 0.05); hiss(0.35, 300, 3600, 0.1, 0, 'bandpass', 0.8); }
                if (e.part === 'burst') { element(e.element); boom(0.9); }
                if (e.part === 'pose') [392, 494, 587, 784].forEach((n, i) => tone(n, n, 0.5, 'triangle', 0.05, i * 0.05));
            },
            splashin: () => { hiss(e.hard ? 0.7 : 0.4, 2400, 200, e.hard ? 0.34 : 0.22); tone(240, 70, 0.2, 'sine', 0.14); },
            splashout: () => { hiss(0.45, 400, 3200, 0.24, 0, 'bandpass', 0.35); tone(200, 520, 0.18, 'sine', 0.08); },
            crack: () => { for (let i = 0; i < 9; i++) hiss(0.09, 900 + Math.random() * 1600, 300, 0.16, i * 0.28 + Math.random() * 0.1, 'bandpass', 2); tone(55, 40, 2.8, 'sawtooth', 0.07); },
            collapse: () => { hiss(2.4, 1400, 60, 0.4); tone(90, 28, 1.6, 'sine', 0.3); for (let i = 0; i < 6; i++) tone(140 - i * 12, 45, 0.3, 'triangle', 0.1, 0.2 + i * 0.22); },
            rubble: () => { hiss(0.8, 2200, 120, 0.3); tone(120, 40, 0.35, 'sine', 0.22); for (let i = 0; i < 4; i++) hiss(0.07, 1800, 600, 0.12, 0.25 + i * 0.11, 'bandpass', 2); },
            crystal: () => [880, 1175, 1568, 2349].forEach((n, i) => tone(n, n * 1.01, 0.3, 'sine', 0.08, i * 0.05)),
            fizzle: () => hiss(0.5, 6000, 1800, 0.12, 0, 'highpass'),
            floe: () => { for (let i = 0; i < 5; i++) tone(1500 + Math.random() * 1900, 700, 0.09, 'triangle', 0.045, i * 0.03); hiss(0.2, 5000, 2600, 0.08, 0, 'highpass'); },
            spread: () => { voices.volt(1); tone(70, 900, 0.3, 'sawtooth', 0.06); hiss(0.5, 3000, 900, 0.16, 0.05); },
            tide: () => {
                if (e.doing === 'warning') [147, 147].forEach((n, i) => tone(n, n * 0.97, 0.7, 'triangle', 0.09, i * 0.8));  // a low horn, twice
                else hiss(3.5, e.doing === 'rising' ? 200 : 700, e.doing === 'rising' ? 700 : 200, 0.18, 0, 'bandpass', 1.6);
            },
            fly: () => { whoosh(300, 1800, 0.35, 0.14); tone(392, 587, 0.3, 'sine', 0.05); },
            escape: () => { whoosh(600, 4200, 0.25, 0.24); [784, 1175].forEach((n, i) => tone(n, n * 1.2, 0.18, 'triangle', 0.08, i * 0.04)); },
            windwarn: () => { hiss(1.4, 250, 1400, 0.16, 0, 'bandpass', 1.2); tone(330, 660, 1.2, 'sine', 0.035); },
            wind: () => hiss(2.6, 900, 300, 0.26, 0, 'bandpass', 0.5),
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
                // What kind of blow it was can be heard: a whip in the air, a rise for a launcher, a drop for a slam
                if (e.key === 'air') { hiss(0.09, 5200 * vary(), 1600, 0.2); tone(900, 1500, 0.07, 'triangle', 0.06); }
                if (e.key === 'launcher') { tone(180, 900, 0.22, 'sine', 0.13); whoosh(500, 3800, 0.24, 0.14); }
                if (e.key === 'slam' || e.key === 'smash') { tone(140, 30, 0.34, 'sine', 0.3); hiss(0.2, 700, 70, 0.2, 0.02, 'lowpass'); }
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
            ringout: () => { if (match.arena.lives) { tone(700, 90, 1.1, 'sine', 0.1); hiss(1.1, 3000, 200, 0.2, 0, 'bandpass', 0.3); tone(196, 98, 0.5, 'triangle', 0.12, 0.7); return; }
                 hiss(0.7, 1200, 80, 0.38); tone(300, 60, 0.6, 'sine', 0.14); },
            denied: () => { if (f && f.i === 0) tone(170, 140, 0.09, 'square', 0.035); },
            ko: () => { punch(2); boom(2); [523, 415, 330, 262].forEach((n, i) => tone(n, n, 0.35, 'triangle', 0.1, 0.5 + i * 0.16)); },
            victory: () => [523, 659, 784, 1047, 1319].forEach((n, i) => tone(n, n, 0.45, 'triangle', 0.09, i * 0.11)),
        };
        if (!settings.audio) return;
        out = fx;
        if (sounds[e.type]) sounds[e.type]();
    }

    // A small drum and bass loop that quickens when someone is close to losing
    function music(match, running) {
        if (!running || !settings.music || !ready()) return;
        if (nextBeat < ac.currentTime) nextBeat = ac.currentTime + 0.05;
        if (match.boss) return ({ colossus: mountainMusic, serpent: tideMusic }[match.fighters[1].def.id] || wardenMusic)(match.boss);
        const low = Math.min(...match.fighters.map(f => f.hp)) < 35;
        const step = low ? 0.19 : 0.235;
        const bass = [110, 110, 0, 110, 131, 0, 98, 0, 110, 110, 0, 110, 147, 0, 131, 98];
        out = tunes;
        while (nextBeat < ac.currentTime + 0.25) {
            const at = nextBeat - ac.currentTime, i = beat++ % 16;
            if (bass[i]) tone(bass[i], bass[i] * 0.98, step * 0.9, 'triangle', 0.05, at);
            if (i % 4 === 0) tone(130, 45, 0.14, 'sine', 0.09, at);
            if (i % 4 === 2) hiss(0.07, 5000, 3500, 0.035, at);
            if (low && i % 2 === 1) tone(bass[(i + 3) % 16] * 4 || 440, 440, 0.1, 'sine', 0.022, at);
            nextBeat += step;
        }
        out = fx;
    }

    // The Warden's own theme: a slow march under an old bell, which gathers drums and pace with each phase
    function wardenMusic(boss) {
        const phase = boss.phase, step = [0, 0.27, 0.235, 0.2][phase];
        const bass = [73, 0, 73, 0, 73, 0, 87, 82, 73, 0, 73, 0, 98, 0, 87, 65];
        const bell = [294, 0, 0, 349, 0, 0, 330, 0, 294, 0, 0, 440, 0, 392, 0, 0];
        out = tunes;
        while (nextBeat < ac.currentTime + 0.25) {
            const at = nextBeat - ac.currentTime, i = beat++ % 16;
            if (bass[i]) tone(bass[i], bass[i] * 0.99, step * 1.6, 'sawtooth', 0.035, at);
            if (i % 8 === 0) { tone(110, 36, 0.3, 'sine', 0.14, at); tone(147, 147, step * 8, 'triangle', 0.025, at); }
            if (i % 8 === 6 || phase > 1 && i % 8 === 3) tone(95, 40, 0.16, 'sine', 0.09, at);
            if (bell[i] && !boss.scene) { tone(bell[i], bell[i], 0.7, 'sine', 0.035, at); tone(bell[i] * 2.76, bell[i] * 2.76, 0.25, 'sine', 0.008, at); }
            if (phase > 1 && i % 4 === 2) hiss(0.08, 3800, 2500, 0.03, at);
            if (phase > 2 && i % 2 === 1) tone(bass[i - 1] * 4 || 294, bass[i - 1] * 4 || 294, 0.09, 'square', 0.012, at);
            nextBeat += step;
        }
        out = fx;
    }

    // The mountain: great slow drums, a low horn that swells, and grit that joins as it breaks
    function mountainMusic(boss) {
        const phase = boss.phase, step = [0, 0.36, 0.31, 0.27][phase];
        const bass = [55, 0, 0, 55, 0, 0, 58, 0, 55, 0, 0, 55, 65, 0, 58, 0];
        out = tunes;
        while (nextBeat < ac.currentTime + 0.25) {
            const at = nextBeat - ac.currentTime, i = beat++ % 16;
            if (bass[i]) tone(bass[i], bass[i] * 0.97, step * 1.8, 'sawtooth', 0.045, at);
            if (i % 8 === 0 || i % 8 === 3) { tone(80, 30, 0.5, 'sine', i % 8 ? 0.1 : 0.18, at); hiss(0.12, 500, 120, 0.06, at, 'lowpass'); }
            // the horn: two notes a bar, held, silent while a scene plays
            if (i % 8 === 4 && !boss.scene) { const note = [147, 156, 196, 175][(beat >> 3) % 4]; tone(note, note, step * 5, 'sawtooth', 0.016, at); tone(note * 1.5, note * 1.5, step * 5, 'triangle', 0.02, at); }
            if (phase > 1 && i % 2 === 1) tone(110, 45, 0.1, 'sine', 0.06, at);
            if (phase > 2 && i % 4 === 2) hiss(0.1, 2200, 700, 0.05, at);
            nextBeat += step;
        }
        out = fx;
    }

    // The lagoon: a rolling arpeggio over a deep pulse, with the sea breathing, faster as the water climbs
    function tideMusic(boss) {
        const phase = boss.phase, step = [0, 0.22, 0.19, 0.165][phase];
        const run = [262, 311, 392, 523, 392, 311, 247, 311, 392, 494, 392, 311];
        const bass = [65, 0, 0, 0, 0, 0, 62, 0, 0, 58, 0, 0];
        out = tunes;
        while (nextBeat < ac.currentTime + 0.25) {
            const at = nextBeat - ac.currentTime, n = beat++, i = n % 12;
            if (!boss.scene) tone(run[i] * (phase > 2 && n % 24 >= 12 ? 1.335 : 1), run[i], step * 1.7, 'sine', 0.028, at);
            if (bass[i]) tone(bass[i], bass[i] * 0.98, step * 3, 'triangle', 0.07, at);
            if (i === 0) hiss(step * 10, 250, 900, 0.035, at, 'lowpass', step * 5);
            if (phase > 1 && i % 6 === 0) tone(105, 38, 0.3, 'sine', 0.14, at);
            if (phase > 2 && i % 3 === 2) hiss(0.06, 6000, 4000, 0.025, at, 'highpass');
            nextBeat += step;
        }
        out = fx;
    }

    // The sound of the place: moving air, louder in the sky, louder still in a gust or while flying
    function ambience(match, running, place) {
        if (running && settings.audio) ready();
        if (!ac) return;
        if (!blow) {
            blow = ac.createBufferSource(); blow.buffer = noise; blow.loop = true;
            blowTone = ac.createBiquadFilter(); blowTone.type = 'lowpass';
            howl = ac.createGain(); howl.gain.value = 0;
            blow.connect(blowTone); blowTone.connect(howl); howl.connect(air); blow.start();
        }
        const me = match && match.fighters[0], wind = match && match.wind;
        const gust = wind ? (wind.warning ? 0.2 : wind.strength) : 0;
        const rush = me ? Math.min(1, Math.hypot(me.vel.x, me.vel.y, me.vel.z) / 14) * (me.body.grounded ? 0.2 : 1) : 0;
        const base = { titan: 0.042, lagoon: 0.034, gate: 0.045, frost: 0.05, void: 0.03, ember: 0.025, ruins: 0.02 }[place] || 0.02;
        const deep = !!(me && match.tide && me.swim && me.pos.y < match.tide.level - 1.5);
        muffle.frequency.setTargetAtTime(running && deep ? 650 : 20000, ac.currentTime, 0.08);
        const swell = place === 'lagoon' ? 1 + Math.sin(ac.currentTime * 0.9) * 0.55 : 1;  // the sea comes and goes
        howl.gain.setTargetAtTime(running && settings.audio ? base * swell + gust * 0.12 + rush * 0.06 : 0, ac.currentTime, 0.15);
        blowTone.frequency.setTargetAtTime((place === 'ember' ? 220 : 420) + gust * 900 + rush * 1400, ac.currentTime, 0.2);
    }

    // Menu taps
    const ui = () => { if (settings.audio && ready()) { out = fx; tone(660, 990, 0.07, 'sine', 0.07); } };

    // Phones only let sound start from a touch
    return { on, music, ambience, ui, unlock: ready, stop() { if (howl) howl.gain.value = 0; if (muffle) muffle.frequency.value = 20000; if (ac) ac.suspend(); } };
}
