// A gift is a link. Everything in it (who it is from, who it is for, a short message, how Lumi looks) is written after the
// # of the address, which browsers never send to a server: only somebody holding the link can read it. No drawing here.
export const SITE = 'https://winterlight-realms.pages.dev/';   // the public copy, built by design/make_winter_site.py
const LIMIT = { t: 24, f: 24, m: 160 };
const tidy = (v, n) => [...String(v === undefined || v === null ? '' : v).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]+/g, ' ').trim()].slice(0, n).join('');
export function clean(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    const g = { to: tidy(raw.t, LIMIT.t), from: tidy(raw.f, LIMIT.f), text: tidy(raw.m, LIMIT.m), skin: /^[a-z]{1,20}$/.test(raw.s) ? raw.s : '' };
    return g.from || g.text ? g : null;
}
export function wrap({ to, from, text, skin }) {
    const bytes = new TextEncoder().encode(JSON.stringify({ t: tidy(to, LIMIT.t), f: tidy(from, LIMIT.f), m: tidy(text, LIMIT.m), s: skin || '' })); let s = ''; for (const b of bytes) s += String.fromCharCode(b);
    return 'gift=' + btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function unwrap(hash) {
    const m = /(?:^#?|&)gift=([A-Za-z0-9_-]{4,2000})/.exec(String(hash || '')); if (!m) return null;
    try { const s = atob(m[1].replace(/-/g, '+').replace(/_/g, '/')); return clean(JSON.parse(new TextDecoder().decode(Uint8Array.from(s, c => c.charCodeAt(0))))); } catch (e) { return null; }
}
// Where links should lead: the page itself when it is on the web, the public copy when it runs inside the app
export const home = at => (/^https:$/.test(at.protocol) ? at.origin + '/' : SITE);
