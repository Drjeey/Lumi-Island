// Every sound is made here from tones and noise. Silent until Sound is switched on.
export function createAudio(settings) {
    let ctx = null, out = null, noise = null, air = null;
    function start() {
        if (!settings.sound) return null;
        if (!ctx) {
            ctx = new (window.AudioContext || window.webkitAudioContext)();
            out = ctx.createGain(); out.gain.value = 0.5; out.connect(ctx.destination);
            noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
            const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
            // a little wind through the glade
            const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(); air = ctx.createGain();
            src.buffer = noise; src.loop = true; f.type = 'lowpass'; f.frequency.value = 420; air.gain.value = 0.05; src.connect(f).connect(air).connect(out); src.start();
        }
        if (ctx.state === 'suspended') ctx.resume();
        return ctx;
    }
    function tone(from, to, length, { type = 'sine', vol = 0.3, at = 0, wobble = 0, pan = 0 } = {}) {
        const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain(), p = ctx.createStereoPanner();
        o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + length);
        if (wobble) { const w = ctx.createOscillator(), a = ctx.createGain(); w.frequency.value = wobble; a.gain.value = from * 0.08; w.connect(a).connect(o.frequency); w.start(t); w.stop(t + length); }
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + length);
        p.pan.value = pan; o.connect(g).connect(p).connect(out); o.start(t); o.stop(t + length + 0.05);
    }
    function puff(length, frequency, vol, pan = 0) {
        const t = ctx.currentTime, src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), p = ctx.createStereoPanner();
        src.buffer = noise; f.type = 'bandpass'; f.frequency.value = frequency; f.Q.value = 0.7;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + length * 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + length);
        p.pan.value = pan; src.connect(f).connect(g).connect(p).connect(out); src.start(t, Math.random()); src.stop(t + length);
    }
    // vol and pan come from where the sound is
    const SOUNDS = {
        chirp: (v, pan) => { tone(520, 900, 0.16, { type: 'triangle', vol: v, pan }); tone(760, 640, 0.22, { type: 'triangle', vol: v * 0.8, at: 0.17, pan }); },
        curious: (v, pan) => tone(330, 560, 0.4, { type: 'triangle', vol: v, wobble: 11, pan }),
        trill: (v, pan) => tone(600, 980, 0.55, { type: 'triangle', vol: v, wobble: 17, pan }),
        purr: (v, pan) => { for (let i = 0; i < 3; i++) tone(110, 96, 0.6, { type: 'sawtooth', vol: v * 0.35, wobble: 24, at: i * 0.65, pan }); },
        yelp: (v, pan) => tone(900, 420, 0.25, { type: 'square', vol: v * 0.4, pan }),
        yawn: (v, pan) => tone(480, 190, 1.1, { type: 'triangle', vol: v * 0.7, wobble: 4, pan }),
        snore: (v, pan) => puff(1.4, 180, v * 0.5, pan),
        chomp: (v, pan) => { for (let i = 0; i < 4; i++) tone(240, 120, 0.09, { type: 'square', vol: v * 0.25, at: 0.7 + i * 0.28, pan }); },
        flap: (v, pan) => puff(0.28, 300, v, pan),
        flame: (v, pan) => puff(0.9, 700, v * 1.4, pan),
        step: (v, pan) => puff(0.1, 240, v * 0.7, pan),
        pick: v => tone(660, 990, 0.14, { vol: v }),
        throw: v => puff(0.3, 1100, v * 0.7),
        bounce: (v, pan) => tone(300, 180, 0.15, { vol: v * 0.6, pan }),
        jump: v => tone(340, 620, 0.16, { vol: v * 0.5 }),
        met: v => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.6, { vol: v * 0.6, at: i * 0.12 })),
        stage: v => [392, 523, 659, 784].forEach((f, i) => tone(f, f * 1.01, 1.1, { type: 'triangle', vol: v * 0.5, at: i * 0.16 })),
    };
    return {
        play(name, vol = 0.3, pan = 0) { if (start() && SOUNDS[name] && vol > 0.01) SOUNDS[name](vol, Math.max(-1, Math.min(1, pan))); },
        wake() { start(); if (ctx && air) air.gain.value = settings.sound ? 0.05 : 0; },
        hush() { if (ctx) ctx.suspend(); },
    };
}
