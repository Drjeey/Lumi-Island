// What Dragon Realms remembers. Anything unexpected in a saved file falls back to the default.
export const NAMES = ['Pip', 'Cinder', 'Sorrel', 'Nib', 'Ash'];  // for the hatchling
export const EGGS = ['hidden', 'nest', 'hatched'];
export const DEFAULTS = { sound: false, reducedMotion: false, skin: 'mine', look: 1, trust: 0, met: false, intro: false, treats: 0, fetches: 0, pets: 0, egg: 'hidden', warmth: 0, baby: 'Pip', care: 0, embers: 0, flights: 0, kindled: 0, keeper: false, elder: false, leaves: 0, lanterns: 0, dances: 0, visited: false, decor: ['', '', '', '', '', ''], scales: 'ember', homed: false, frosted: false, seals: 0, rime: false, rimeHome: false, greetings: 0, wilded: false, blooms: 0, fern: false, fernHome: false, fernGreetings: 0, stormed: false, beacons: 0, volt: false, voltHome: false, voltGreetings: 0 };
export function clean(raw, reducedMotion = false) {
    const out = { ...DEFAULTS, reducedMotion };
    out.decor = [...DEFAULTS.decor];
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
    for (const k in DEFAULTS) if (typeof raw[k] === typeof DEFAULTS[k]) out[k] = raw[k];
    for (const k of ['trust', 'treats', 'fetches', 'pets', 'warmth', 'care', 'embers', 'flights', 'dances', 'greetings', 'fernGreetings', 'voltGreetings']) out[k] = Number.isFinite(out[k]) ? Math.max(0, Math.min(['trust', 'warmth', 'care'].includes(k) ? 100 : 100000, out[k])) : 0;
    for (const k of ['kindled', 'leaves', 'lanterns', 'seals', 'blooms', 'beacons']) out[k] = Number.isInteger(out[k]) && out[k] >= 0 && out[k] <= 7 ? out[k] : 0;
    const kept = Array.isArray(raw.decor) ? raw.decor : [];
    out.decor = DEFAULTS.decor.map((_, i) => (typeof kept[i] === 'string' && /^[a-z]{1,12}$/.test(kept[i]) ? kept[i] : ''));
    if (!/^[a-z]{1,12}$/.test(out.scales)) out.scales = 'ember';
    if (!EGGS.includes(out.egg)) out.egg = 'hidden';
    if (!NAMES.includes(out.baby)) out.baby = 'Pip';
    out.look = Number.isFinite(out.look) ? Math.max(0.4, Math.min(2, out.look)) : 1;
    if (!/^[a-z]{1,20}$/.test(out.skin)) out.skin = 'mine';
    return out;
}
