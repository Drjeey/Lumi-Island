// What a phone shows over the snow, besides the thumbs: a round map of the ground close by, a compass strip along the top, and
// how many Star Fragments are found. The map is drawn from the same height, path and water rules the world is built from, and
// the star on both is the place the current step really points at. The page's own buttons stay real buttons.
const PI = Math.PI, hyp = Math.hypot, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), mix = (a, b, t) => a + (b - a) * t, NEAR = 24;
// Clockwise from north, for something dx east and dz south of here (north is -z)
export const bearing = (dx, dz) => Math.atan2(dx, -dz);
// Which way the camera looks, on the same scale
export const facing = yaw => wrap(-yaw);

function chart(land) {
    const N = 200, half = land.indoors ? Math.max(land.indoors.w, land.indoors.d) + 2 : land.radius + 8, k = N / (half * 2), c = document.createElement('canvas'), H = new Float32Array(N * N); c.width = c.height = N; const x = c.getContext('2d'), im = x.createImageData(N, N), at = i => (i + 0.5) / k - half;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) H[j * N + i] = land.heightAt(at(i), at(j));
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const X = at(i), Z = at(j), h = H[j * N + i], lit = Math.max(-1, Math.min(1, (h - H[Math.max(0, j - 1) * N + Math.max(0, i - 1)]) * k * 0.55)); let p;
        if (land.indoors) p = Math.abs(X) < land.indoors.w && Math.abs(Z) < land.indoors.d ? [150, 104, 70] : [44, 30, 26];
        else if (land.sky) p = h > -20 ? [226, 234, 250] : [52, 70, 122];
        else if (land.water && land.water.at(X, Z)) p = land.water.thick ? [104, 58, 34] : [46, 92, 128];
        else if (land.iceAt && land.iceAt(X, Z)) p = [140, 196, 222];
        else { const w = Math.min(1, land.pathAt(X, Z) + (land.road ? Math.max(0, 1.6 - land.road(X, Z)[0] / 2.6) : 0)), s = 1 + lit * 0.42; p = [mix(214, 176, w) * s, mix(226, 142, w) * s, mix(244, 108, w) * s]; }
        im.data.set([p[0], p[1], p[2], 255], (j * N + i) * 4);
    }
    x.putImageData(im, 0, 0); x.setTransform(k, 0, 0, k, N / 2, N / 2);
    for (const t of land.pines || []) { x.fillStyle = '#2F6B57'; x.beginPath(); x.arc(t.x, t.z, 1.15 * (t.s || 1), 0, 7); x.fill(); }
    if (land.tree) { x.fillStyle = '#1F5B46'; x.beginPath(); x.arc(land.tree.x, land.tree.z, land.tree.r, 0, 7); x.fill(); x.lineWidth = 0.5; x.strokeStyle = '#FFC766'; x.stroke(); }
    for (const h of land.houses || []) { x.save(); x.translate(h.x, h.z); x.rotate(-h.turn); x.fillStyle = '#7A2A28'; x.fillRect(-h.w / 2 - 0.4, -h.d / 2 - 0.4, h.w + 0.8, h.d + 0.8); x.fillStyle = '#B3463F'; x.fillRect(-h.w / 2, -h.d / 2, h.w, h.d / 2); x.restore(); }
    return { c, half };
}

export function createRadar({ map, strip, pips }) {
    const charts = {}, m = map.getContext('2d'), s = strip.getContext('2d'); let wait = 0, stars = -1;
    const star = (x, cx, cy, r) => { x.beginPath(); for (let i = 0; i < 10; i++) { const a = i * PI / 5 - PI / 2, q = i % 2 ? r * 0.46 : r; x.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } x.closePath(); x.fillStyle = '#FFC766'; x.fill(); x.lineWidth = r * 0.22; x.strokeStyle = '#4A2C1A'; x.stroke(); };
    return {
        // me: {x, z, yaw}; look: the camera's yaw; to: where the step points, or nothing; near: people
        draw(dt, { land, me, look, to, near, found }) {
            if (found !== stars) { stars = found; [...pips.children].forEach((p, i) => p.classList.toggle('lit', i < found)); pips.setAttribute('aria-label', `${found} of 7 Star Fragments`); }
            if ((wait -= dt) > 0) return; wait = 0.05;
            const W = map.width, R = W / 2, view = land.indoors ? 15 : NEAR, k = R / view, base = charts[land.id] || (charts[land.id] = chart(land)); m.clearRect(0, 0, W, W); m.save(); m.beginPath(); m.arc(R, R, R - 2, 0, 7); m.clip(); m.fillStyle = land.sky ? '#34467A' : land.water && !land.water.thick ? '#2E5C80' : '#C9D6EC'; m.fillRect(0, 0, W, W);
            m.imageSmoothingEnabled = true; const S = base.half * 2 * k; m.drawImage(base.c, R - (me.x + base.half) * k, R - (me.z + base.half) * k, S, S);
            for (const p of near) { const dx = (p.x - me.x) * k, dz = (p.z - me.z) * k; if (hyp(dx, dz) > R) continue; m.beginPath(); m.arc(R + dx, R + dz, W * 0.03, 0, 7); m.fillStyle = '#FFF8EC'; m.fill(); m.lineWidth = W * 0.014; m.strokeStyle = '#14302B'; m.stroke(); }
            // the wedge Lumi is looking into, then Lumi
            const f = facing(look); m.beginPath(); m.moveTo(R, R); m.arc(R, R, R * 0.62, f - PI / 2 - 0.5, f - PI / 2 + 0.5); m.closePath(); m.fillStyle = 'rgba(255, 199, 102, .28)'; m.fill(); m.save(); m.translate(R, R); m.rotate(bearing(Math.sin(me.yaw), Math.cos(me.yaw))); m.beginPath(); const a = W * 0.075; m.moveTo(0, -a); m.lineTo(a * 0.78, a * 0.85); m.lineTo(0, a * 0.42); m.lineTo(-a * 0.78, a * 0.85); m.closePath(); m.fillStyle = '#FFC766'; m.fill(); m.lineWidth = W * 0.016; m.strokeStyle = '#2A211C'; m.stroke(); m.restore(); m.restore();
            if (to) { let dx = (to.x - me.x) * k, dz = (to.z - me.z) * k; const d = hyp(dx, dz), far = R * 0.86; if (d > far) { dx *= far / d; dz *= far / d; } star(m, R + dx, R + dz, W * 0.085); }
            // the strip: a hundred and sixty degrees of what is ahead
            const fit = strip.clientWidth * 2; if (fit && fit !== strip.width) strip.width = fit;
            const w = strip.width, h = strip.height, mid = h * 0.5, wide = w < 360 ? 1.05 : 1.4, X = b => w / 2 + wrap(b - f) / wide * (w / 2); s.clearRect(0, 0, w, h); s.fillStyle = 'rgba(255, 248, 236, .85)'; s.fillRect(w * 0.02, mid - 1, w * 0.96, 2); s.textAlign = 'center'; s.textBaseline = 'middle';
            ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'].forEach((name, i) => { const b = i * PI / 4, off = Math.abs(wrap(b - f)); if (off > wide * 0.94) return; const x = X(b); s.globalAlpha = Math.min(1, (wide - off) * 2.4); s.font = `800 ${h * (i % 2 ? 0.36 : 0.5)}px "Segoe UI", system-ui, sans-serif`; s.lineWidth = h * 0.16; s.strokeStyle = 'rgba(16, 38, 35, .85)'; s.strokeText(name, x, mid); s.fillStyle = i ? '#FFF8EC' : '#FFC766'; s.fillText(name, x, mid); }); s.globalAlpha = 1;
            if (to && hyp(to.x - me.x, to.z - me.z) > 1.5) { const b = wrap(bearing(to.x - me.x, to.z - me.z) - f); star(s, w / 2 + Math.max(-0.95, Math.min(0.95, b / wide)) * (w / 2), mid, h * 0.4); }
        },
    };
}
