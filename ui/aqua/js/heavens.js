// The hours and the weather, as numbers: where the sun and the moon stand, the colours of the sky at every hour, how bright
// the day is, and what clouds, rain, storm and mist change. sea.js and scenery.js show them. No browser needed.
import { smooth } from './world.js';

export const DAY = 1200, MORNING = 9;   // seconds from one morning to the next, and the hour every visit begins at
const lerp = (a, b, k) => a + (b - a) * k, mix = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
// hour, high sky, middle, horizon, the glow round the sun, sunlit cloud, shaded cloud, sunlight, its strength, daylight in the water, stars, shadows leaning to, lights leaning to
const HOURS = [
    [0, [0.035, 0.06, 0.2], [0.07, 0.15, 0.36], [0.2, 0.34, 0.52], [0.3, 0.42, 0.62], [0.42, 0.52, 0.74], [0.12, 0.17, 0.34], [0.66, 0.78, 1], 0.24, [0.27, 0.37, 0.62], 1, [0.02, 0.05, 0.15], [0.95, 0.99, 1.08]],
    [4.6, [0.05, 0.08, 0.25], [0.12, 0.2, 0.44], [0.32, 0.4, 0.58], [0.42, 0.42, 0.6], [0.5, 0.54, 0.74], [0.18, 0.2, 0.4], [0.66, 0.78, 1], 0.18, [0.32, 0.4, 0.62], 0.8, [0.03, 0.05, 0.15], [0.96, 0.98, 1.06]],
    [6, [0.16, 0.28, 0.6], [0.48, 0.55, 0.8], [1, 0.76, 0.62], [1, 0.62, 0.38], [1, 0.84, 0.76], [0.56, 0.48, 0.68], [1, 0.76, 0.55], 0.26, [0.7, 0.68, 0.76], 0.12, [0.05, 0.03, 0.11], [1.05, 0.99, 0.93]],
    [7.6, [0.13, 0.4, 0.8], [0.42, 0.7, 0.92], [0.96, 0.92, 0.84], [1, 0.82, 0.56], [1, 0.96, 0.89], [0.66, 0.7, 0.86], [1, 0.9, 0.74], 0.46, [0.94, 0.95, 0.96], 0, [0.015, 0.03, 0.08], [1.03, 1, 0.95]],
    [10, [0.075, 0.34, 0.79], [0.29, 0.66, 0.95], [0.8, 0.93, 0.95], [1, 0.88, 0.62], [1, 0.995, 0.965], [0.68, 0.79, 0.93], [1, 0.945, 0.84], 0.52, [1, 1, 1], 0, [0, 0.022, 0.06], [1.02, 1.005, 0.965]],
    [15, [0.085, 0.35, 0.79], [0.31, 0.67, 0.94], [0.84, 0.92, 0.91], [1, 0.87, 0.58], [1, 0.99, 0.94], [0.69, 0.77, 0.91], [1, 0.93, 0.8], 0.53, [1, 1, 1], 0, [0.005, 0.022, 0.06], [1.03, 1.005, 0.955]],
    [17.6, [0.12, 0.3, 0.68], [0.45, 0.62, 0.83], [1, 0.84, 0.6], [1, 0.72, 0.36], [1, 0.89, 0.7], [0.68, 0.6, 0.74], [1, 0.82, 0.56], 0.5, [0.98, 0.9, 0.84], 0, [0.025, 0.02, 0.09], [1.06, 1, 0.9]],
    [19, [0.12, 0.17, 0.48], [0.46, 0.4, 0.68], [1, 0.6, 0.46], [1, 0.5, 0.28], [1, 0.7, 0.62], [0.46, 0.36, 0.58], [1, 0.66, 0.46], 0.22, [0.7, 0.62, 0.72], 0.2, [0.05, 0.02, 0.13], [1.06, 0.97, 0.94]],
    [20.6, [0.045, 0.08, 0.27], [0.12, 0.18, 0.43], [0.36, 0.38, 0.58], [0.4, 0.38, 0.6], [0.48, 0.5, 0.74], [0.16, 0.18, 0.38], [0.66, 0.78, 1], 0.18, [0.36, 0.42, 0.65], 0.8, [0.03, 0.04, 0.15], [0.96, 0.98, 1.07]],
    [24, null],
]; HOURS[HOURS.length - 1] = [24, ...HOURS[0].slice(1)];
const KEYS = ['top', 'middle', 'low', 'glow', 'lit', 'shade', 'light', 'strength', 'water', 'stars', 'cool', 'warm'];
export const hourAt = t => (((MORNING + t / DAY * 24) % 24) + 24) % 24;

// --- weather: cloud 0 to 1, rain, wind (how high the waves go), mist, and how much light it takes ---
export const WEATHERS = {
    fair: { cloud: 0.42, rain: 0, swell: 1, mist: 0, dim: 0, name: 'Fair' }, clear: { cloud: 0.16, rain: 0, swell: 0.75, mist: 0, dim: 0, name: 'Clear' }, cloudy: { cloud: 0.74, rain: 0, swell: 1.15, mist: 0.1, dim: 0.16, name: 'Cloudy' },
    rain: { cloud: 0.88, rain: 0.6, swell: 1.35, mist: 0.24, dim: 0.3, name: 'Rain' }, storm: { cloud: 1, rain: 1, swell: 2.1, mist: 0.32, dim: 0.46, name: 'Storm' }, mist: { cloud: 0.4, rain: 0, swell: 0.55, mist: 0.9, dim: 0.1, name: 'Mist' },
    stars: { cloud: 0.05, rain: 0, swell: 0.6, mist: 0, dim: 0, name: 'Falling stars', night: true },
};
const PLAN = ['fair', 'fair', 'clear', 'cloudy', 'rain', 'fair', 'clear', 'mist', 'fair', 'stars', 'cloudy', 'storm', 'rain', 'fair', 'clear', 'stars'], SPELL = 150;  // each lasts this many seconds
export function weatherOf(t) { const n = Math.floor(Math.max(0, t) / SPELL), id = PLAN[n % PLAN.length], h = hourAt(t); return id === 'stars' && h > 5 && h < 20.5 ? 'clear' : id; }
// The weather that is, moving slowly towards the weather that comes
export function createWeather() {
    const w = { ...WEATHERS.fair, kind: 'fair', kept: '', bow: 0, flash: 0, next: 6 };
    w.step = (dt, t, steady = false) => {
        const was = w.kind; w.kind = steady ? 'fair' : w.kept || weatherOf(t); const to = WEATHERS[w.kind], k = 1 - Math.exp(-dt * 0.16);
        for (const key of ['cloud', 'rain', 'swell', 'mist', 'dim']) w[key] = lerp(w[key], to[key], k);
        w.bow = Math.max(0, Math.min(1, w.bow + dt * (w.rain > 0.02 && w.rain < 0.34 && w.kind !== 'rain' && w.kind !== 'storm' ? 0.12 : -0.05)));  // a rainbow, once the rain is leaving
        w.flash = Math.max(0, w.flash - dt * 2.6); let thunder = false;
        if (w.kind === 'storm' && w.rain > 0.8 && (w.next -= dt) < 0) { w.next = 9 + (Math.sin(t * 7.3) + 1) * 7; w.flash = 1; thunder = true; }
        return { changed: was !== w.kind, thunder };
    };
    return w;
}
// Everything the sky needs at an hour. sun: where the disc is. moon: where the moon is. from: where the light comes from
export function skyAt(hour, w = WEATHERS.fair) {
    let i = 0; while (i < HOURS.length - 2 && hour >= HOURS[i + 1][0]) i++;
    const a = HOURS[i], b = HOURS[i + 1], k = smooth(a[0], b[0], hour), out = { hour };
    KEYS.forEach((key, n) => { const p = a[n + 1], q = b[n + 1]; out[key] = typeof p === 'number' ? lerp(p, q, k) : mix(p, q, k); });
    const unit = (x, y, z) => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; }, s = (hour - 5.6) / 13.6 * Math.PI, m = ((hour + 24 - 18.6) % 24) / 11.6 * Math.PI;
    out.sun = unit(Math.cos(s) * 0.98, Math.sin(s) * 0.86, 0.36 + Math.sin(s) * 0.04); out.moon = unit(Math.cos(m) * 0.8, Math.sin(m) * 0.72, 0.55);
    out.day = smooth(5.3, 6.4, hour) * (1 - smooth(18.8, 19.8, hour)); const lit = out.day > 0.5 ? out.sun : out.moon; out.from = unit(lit[0], Math.max(0.24, lit[1]), lit[2]);
    out.beam = Math.abs(out.day - 0.5) * 2;   // the change from sun to moon happens while neither shines
    out.night = 1 - smooth(5, 7, hour) * (1 - smooth(18.6, 20.6, hour)); out.dusk = Math.max(smooth(4.8, 6.2, hour) * (1 - smooth(6.6, 8.4, hour)), smooth(16.4, 18.4, hour) * (1 - smooth(19.2, 20.6, hour)));
    // grey comes with cloud, but never without some colour
    const g = w.dim, grey = c => { const l = c[0] * 0.3 + c[1] * 0.55 + c[2] * 0.15; return mix(c, [l * 0.86, l * 0.96, l * 1.06], Math.min(1, g * 1.5)).map(v => v * (1 - g * 0.42)); };
    for (const key of ['top', 'middle', 'low', 'lit', 'shade']) out[key] = grey(out[key]); out.glow = out.glow.map(v => v * (1 - g * 1.4)); out.water = out.water.map(v => v * (1 - g * 0.36)); out.strength *= 1 - g * 1.1; out.stars *= 1 - w.cloud * 0.7;
    if (w.mist) { out.middle = mix(out.middle, out.low, w.mist * 0.6); out.top = mix(out.top, out.low, w.mist * 0.3); }
    return out;
}
