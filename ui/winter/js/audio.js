// Every sound is made here from tones and noise. Silent until Sound is switched on. Music, ambience and effects each
// have their own volume. The music is written here too: a slow three-beat tune over changing chords.
export function createAudio(settings) {
    let ac = null, out, fx, amb, music, noise, wind, windGain, fire, fireGain, hiss, hissGain, bells = 0, next = 0, beat = 0, mood = 'dim', snap = 0;
    function ready() {
        if (!settings.sound) return false;
        if (!ac) {
            ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = 0.7; out.connect(ac.destination);
            [fx, amb, music] = [0, 0, 0].map(() => { const g = ac.createGain(); g.connect(out); return g; });
            noise = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
            const bed = (type, f0, q) => { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; f.type = type; f.frequency.value = f0; f.Q.value = q; g.gain.value = 0; s.connect(f).connect(g).connect(amb); s.start(); return [f, g]; };
            [wind, windGain] = bed('bandpass', 380, 0.9); [fire, fireGain] = bed('lowpass', 240, 0.6); [hiss, hissGain] = bed('bandpass', 900, 0.7);
            const e = ac.createDelay(2), b = ac.createGain(), l = ac.createBiquadFilter(); e.delayTime.value = 0.38; b.gain.value = 0.36; l.type = 'lowpass'; l.frequency.value = 2200; music.disconnect(); music.connect(out); music.connect(e); e.connect(l).connect(b).connect(e); l.connect(out);
        }
        if (ac.state === 'suspended') ac.resume();
        fx.gain.value = settings.effects; amb.gain.value = settings.ambience; music.gain.value = settings.music * 0.8;
        return true;
    }
    function tone(f, to, len, vol, at = 0, type = 'sine', bus = fx, pan = 0) { const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(), p = ac.createStereoPanner(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.02, len * 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, t + len); p.pan.value = pan; o.connect(g).connect(p).connect(bus); o.start(t); o.stop(t + len + 0.05); }
    function wash(len, f0, f1, vol, at = 0, pan = 0, q = 0.8) { const t = ac.currentTime + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), p = ac.createStereoPanner(); s.buffer = noise; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + len * 0.15); g.gain.exponentialRampToValueAtTime(0.0001, t + len); p.pan.value = pan; s.connect(f).connect(g).connect(p).connect(fx); s.start(t, Math.random() * 2); s.stop(t + len + 0.05); }
    const ring = (f, v, at = 0, bus = fx, pan = 0, len = 2.4) => { tone(f, f, len, v, at, 'sine', bus, pan); tone(f * 2.76, f * 2.76, len * 0.4, v * 0.25, at, 'sine', bus, pan); tone(f * 5.4, f * 5.4, len * 0.14, v * 0.1, at, 'sine', bus, pan); };
    const VOICE = { tove: [155, 0.12], oskar: [120, 0.13], nell: [430, 0.075], ansgar: [135, 0.15] };
    const S = {
        // snow creaks: two short, slightly different crunches
        step: (v, p) => { wash(0.09, 1700 + Math.random() * 900, 700, 0.10 * v, 0, p, 1.4); wash(0.07, 900, 420, 0.09 * v, 0.045, p, 1.2); }, ice: (v, p) => wash(0.2, 3800, 2600, 0.035 * v, 0, p, 2), jump: () => tone(300, 560, 0.13, 0.05), land: () => wash(0.18, 900, 260, 0.2),
        jingle: () => { for (let i = 0; i < 6; i++) ring(2200 + Math.random() * 900, 0.022, i * 0.09, fx, 0, 0.5); }, gate: n => { const f = 523 * 2 ** ([0, 2, 4, 7, 9, 12, 14][Math.min(6, Math.max(0, n - 1))] / 12); ring(f, 0.075, 0, fx, 0, 1.4); ring(f * 2, 0.03, 0.05, fx, 0, 1); }, bump: v => { tone(130, 62, 0.16, 0.2 * v, 0, 'triangle'); wash(0.25, 900, 300, 0.2 * v); },
        burst: () => { wash(0.5, 1400, 260, 0.3); tone(240, 90, 0.2, 0.1); }, throw: () => wash(0.2, 700, 1900, 0.09), splat: (v, p) => wash(0.16, 1500, 420, 0.2 * v, 0, p), cup: (v, p) => { ring(1180 + Math.random() * 300, 0.09 * v, 0, fx, p, 0.6); tone(300, 180, 0.1, 0.06 * v, 0, 'triangle', fx, p); }, cups: () => [659, 784, 988, 1319].forEach((f, i) => ring(f, 0.05, i * 0.1)),
        bell: (v, p) => { ring(523, 0.2 * v, 0, fx, p, 4); ring(523, 0.12 * v, 0.62, fx, p, 4); }, lamp: (v, p) => { wash(0.25, 500, 1500, 0.1 * v, 0, p); ring(880, 0.045, 0.12); ring(1319, 0.03, 0.24); }, bauble: () => [988, 1319, 1568].forEach((f, i) => ring(f, 0.06, i * 0.09, fx, 0, 1.5)), hang: () => { ring(1568 + Math.random() * 500, 0.05, 0, fx, 0, 0.9); wash(0.12, 2600, 1800, 0.05); },
        dig: () => { for (let i = 0; i < 5; i++) wash(0.16, 1300, 500, 0.16, i * 0.32); }, ornament: () => { [392, 494, 587, 784, 988].forEach((f, i) => ring(f, 0.07, i * 0.16, music, 0, 3.4)); tone(196, 196, 3.5, 0.08, 0, 'sine', music); }, step2: () => [587, 784, 988].forEach((f, i) => ring(f, 0.045, i * 0.12)), page: () => wash(0.2, 1700, 3200, 0.06), find: () => [440, 659, 880].forEach((f, i) => ring(f, 0.04, i * 0.18, music)),
        cocoa: () => { wash(0.7, 500, 900, 0.07); tone(330, 440, 0.2, 0.05, 0.6); }, sit: () => { tone(150, 110, 0.12, 0.06, 0, 'triangle'); wash(0.2, 700, 400, 0.07); }, snow: () => { wash(0.3, 1100, 500, 0.16); wash(0.2, 900, 500, 0.12, 0.2); },
        fox: (v, p) => { tone(820, 1180, 0.09, 0.05 * v, 0, 'triangle', fx, p); tone(980, 760, 0.12, 0.05 * v, 0.12, 'triangle', fx, p); }, purr: () => { for (let i = 0; i < 9; i++) tone(170, 140, 0.07, 0.03, i * 0.09, 'triangle'); }, giggle: (v, p) => { for (let i = 0; i < 5; i++) tone(700 + (i % 2) * 190 - i * 30, 820 + (i % 2) * 190 - i * 30, 0.08, 0.045 * v, i * 0.095, 'sine', fx, p); }, hello: (v, p) => { tone(300, 420, 0.13, 0.05 * v, 0, 'triangle', fx, p); tone(380, 330, 0.18, 0.05 * v, 0.15, 'triangle', fx, p); },
        lit: () => { [196, 294, 392, 494, 587, 784, 988, 1175, 1568].forEach((f, i) => ring(f, 0.075, i * 0.24, music, 0, 5)); tone(98, 98, 7, 0.13, 0, 'sine', music); wash(5, 300, 4200, 0.05); for (let i = 0; i < 14; i++) ring([1568, 1976, 2349, 1175][i % 4], 0.018, 2.2 + i * 0.21, music); },
    };
    // Bars of three beats: bass note, then the tune's own steps in the chord's key
    const TUNES = {
        dim: { gap: 0.62, bars: [[220, 262, 330], [175, 262, 349], [196, 247, 294], [165, 247, 330]], tune: [659, 0, 587, 523, 0, 0, 587, 0, 494, 440, 0, 0], v: 0.032 },
        warm: { gap: 0.44, bars: [[196, 294, 392], [165, 247, 392], [131, 262, 330], [147, 294, 370], [196, 294, 392], [123, 294, 370], [131, 262, 330], [147, 294, 440]], tune: [784, 0, 988, 880, 784, 0, 659, 0, 784, 740, 0, 587, 784, 988, 1175, 1109, 0, 988, 880, 784, 659, 740, 0, 0], v: 0.04 },
        night: { gap: 0.8, bars: [[147, 220, 294], [131, 196, 330], [175, 262, 330], [147, 220, 370]], tune: [880, 0, 0, 784, 0, 659, 0, 0, 698, 587, 0, 0], v: 0.028 },
    };
    return {
        play(name, vol = 1, pan = 0) { if (vol > 0.03 && ready() && S[name]) S[name](vol, Math.max(-1, Math.min(1, pan))); },
        voice(who, text) { if (!ready()) return; const [f, gap] = VOICE[who] || [200, 0.1], n = Math.min(14, 3 + Math.floor(text.length / 9)); for (let i = 0; i < n; i++) { const g = f * (0.86 + Math.random() * 0.36); tone(g, g * (i === n - 1 ? 0.8 : 1.06), gap * 0.9, 0.05, i * gap, 'triangle'); } },
        // ride: the sleigh while somebody is on it
        update(gust, nearFire, m, ride) {
            if (!ac || !ready()) return; const now = ac.currentTime;
            wind.frequency.setTargetAtTime(300 + gust * 420, now, 0.6); windGain.gain.setTargetAtTime(0.03 + gust * 0.09, now, 0.6); fireGain.gain.setTargetAtTime(nearFire * 0.3, now, 0.3);
            const v = ride ? Math.abs(ride.speed) : 0, rub = ride && ride.ground ? Math.min(1, v / 16) : 0; hiss.frequency.setTargetAtTime(500 + v * 75 + (ride ? Math.abs(ride.slip) * 170 : 0), now, 0.08); hissGain.gain.setTargetAtTime(rub * 0.1 + (rub ? Math.min(0.09, Math.abs(ride.slip) * 0.025) : 0), now, 0.07);
            if (v > 2 && now > bells) { bells = now + Math.max(0.16, 0.62 - v * 0.03) * (0.9 + Math.random() * 0.2); const f = 2100 + Math.random() * 900; tone(f, f, 0.22, 0.012, 0, 'sine', fx, Math.random() - 0.5); tone(f * 1.52, f * 1.52, 0.14, 0.006, 0.02, 'sine', fx); }
            if (nearFire > 0.1 && now > snap) { snap = now + 0.06 + Math.random() * 0.5; const f = 900 + Math.random() * 1800; tone(f, f * 0.5, 0.02, 0.05 * nearFire, 0, 'triangle', amb); }
            if (settings.music <= 0) return; if (next < now) next = now + 0.1;
            while (next < now + 0.35) {
                const T = TUNES[mood], n = T.bars.length * 3, i = beat % n, at = next - now, bar = T.bars[Math.floor(i / 3)], b = i % 3; if (!i) mood = m;
                if (!b) tone(bar[0] / 2, bar[0] / 2, T.gap * 3.4, T.v * 1.7, at, 'sine', music); tone(bar[b], bar[b], T.gap * 2.2, T.v * 0.55, at, 'triangle', music);
                const f = T.tune[beat % T.tune.length]; if (f && !(Math.floor(beat / n) % 3 === 2 && mood !== 'warm')) ring(f, T.v, at, music, Math.sin(beat) * 0.25, T.gap * 4); beat++; next += T.gap;
            }
        },
        wake: ready, hush() { if (ac) ac.suspend(); },
    };
}
