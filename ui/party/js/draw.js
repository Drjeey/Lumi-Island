// The party's pictures: one flat floor seen a little from above, and Lumis drawn like the one on your phone.
import { W, H, COLOURS, COLS, ROWS, TILE } from './sim.js';

const INK = '#1C1C1E';
const SETS = {  // sky, floor, rim, dots on the floor
    stars: ['#2E2A5C', '#5B4FA0', '#453B82', '#6C60B4'], paint: ['#BFE3FF', '#FFFFFF', '#D8CFC4', '#F2ECE4'], clouds: ['#7CC4FF', '#FFFFFF', '#D5E8FA', '#EDF6FF'],
    warm: ['#FFD9A8', '#A9DB8E', '#7FB765', '#98CE7C'], dash: ['#CFE2FF', '#FFFFFF', '#C3D6F2', '#E7F0FF'],
};

export function lumi(g, x, y, s, colour, o = {}) {
    g.save();
    g.translate(x, y); g.rotate(o.tilt || 0); g.scale(s * (1 + (o.squash || 0)), s * (1 - (o.squash || 0)));
    g.fillStyle = colour;
    g.beginPath(); g.moveTo(-0.62, -0.1); g.bezierCurveTo(-0.6, -0.95, 0.6, -0.95, 0.62, -0.1); g.bezierCurveTo(0.64, 0.3, 0.42, 0.36, 0, 0.36); g.bezierCurveTo(-0.42, 0.36, -0.64, 0.3, -0.62, -0.1); g.fill();
    g.fillStyle = 'rgba(255,255,255,.34)'; g.beginPath(); g.ellipse(-0.2, -0.54, 0.24, 0.1, -0.35, 0, 7); g.fill();
    const f = (o.face || 0) * 0.09;
    g.fillStyle = 'rgba(255,90,115,.5)'; for (const e of [-0.36, 0.36]) { g.beginPath(); g.ellipse(e + f, 0.01, 0.09, 0.055, 0, 0, 7); g.fill(); }
    g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = 0.06;
    for (const e of [-0.19, 0.19]) {
        if (o.mood === 'happy') { g.beginPath(); g.moveTo(e + f - 0.09, -0.13); g.quadraticCurveTo(e + f, -0.3, e + f + 0.09, -0.13); g.stroke(); }
        else if (o.mood === 'dizzy') { g.beginPath(); g.moveTo(e + f - 0.07, -0.25); g.lineTo(e + f + 0.07, -0.11); g.moveTo(e + f + 0.07, -0.25); g.lineTo(e + f - 0.07, -0.11); g.stroke(); }
        else {
            g.fillStyle = INK; g.beginPath(); g.roundRect(e + f - 0.075, -0.32, 0.15, 0.24, 0.075); g.fill();
            g.fillStyle = '#fff'; g.beginPath(); g.arc(e + f + 0.025, -0.25, 0.032, 0, 7); g.fill();
        }
    }
    if (o.mouth) { g.fillStyle = INK; g.beginPath(); g.ellipse(f, -0.02, 0.05, 0.06, 0, 0, 7); g.fill(); }
    g.restore();
}

export function star(g, x, y, r, colour = '#FFC93C', turn = 0) {
    g.fillStyle = colour; g.strokeStyle = colour; g.lineJoin = 'round'; g.lineWidth = r * 0.35;
    g.beginPath();
    for (let i = 0; i < 10; i++) { const a = turn - Math.PI / 2 + i * Math.PI / 5, d = i % 2 ? r * 0.5 : r; g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); }
    g.closePath(); g.fill(); g.stroke();
}

export function createView(canvas) {
    const g = canvas.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let bits = [], w = 0, h = 0, s = 1, holes = [];
    const at = (x, y, z = 0) => [w / 2 + (x - W / 2) * s, h * 0.55 + (y - H / 2) * s * 0.78 - z * s * 0.8];
    const puff = (x, y, colour, n, speed = 3) => { if (calm) n = Math.ceil(n / 4); for (; n > 0; n--) { const a = Math.random() * 7, v = speed * (0.4 + Math.random()); bits.push({ x, y, z: 0.4, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: 2 + Math.random() * 4, t: 0.5 + Math.random() * 0.4, colour }); } };

    return {
        hear(events) {
            for (const e of events) {
                if (e.type === 'bump') puff(e.x, e.y, '#fff', 10, 4);
                if (e.type === 'star') puff(e.x, e.y, '#FFC93C', 8);
                if (e.type === 'splash') puff(e.x, e.y, COLOURS[e.who], 18, 5);
                if (e.type === 'dig') { puff(e.x, e.y, e.found ? '#FFC93C' : '#8A5A3C', e.found ? 24 : 8); holes.push([e.x, e.y]); if (holes.length > 40) holes.shift(); }
                if (e.type === 'off') puff(e.x, e.y, '#fff', 14, 2);
            }
        },
        clear() { bits = []; holes = []; },
        // secret: whose warmth may be shown on this screen (players without a phone)
        draw(game, dt, time, secret) {
            const ratio = Math.min(2, devicePixelRatio || 1);
            if (canvas.width !== Math.round(innerWidth * ratio) || canvas.height !== Math.round(innerHeight * ratio)) { canvas.width = Math.round(innerWidth * ratio); canvas.height = Math.round(innerHeight * ratio); }
            w = innerWidth; h = innerHeight; g.setTransform(ratio, 0, 0, ratio, 0, 0);
            s = Math.min((w - 40) / (W + 0.6), (h - 110) / (H * 0.78 + 1.6));
            const [sky, floor, rim, dot] = SETS[game.id];
            g.fillStyle = sky; g.fillRect(0, 0, w, h);
            if (game.id === 'dash') { race(game, time); return; }
            const [x0, y0] = at(0, 0), fw = W * s, fh = H * s * 0.78, r = s * 0.9;
            if (game.id === 'stars') for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + 0.3 * Math.sin(time * 1.4 + i * 2)})`; g.beginPath(); g.arc((i * 197.3) % w, (i * 83.7) % h, 1.6, 0, 7); g.fill(); }
            if (game.id === 'clouds') cloud(game, floor, rim, time);
            else {
                g.fillStyle = rim; g.beginPath(); g.roundRect(x0, y0 + s * 0.55, fw, fh, r); g.fill();
                g.fillStyle = floor; g.beginPath(); g.roundRect(x0, y0, fw, fh, r); g.fill();
                g.save(); g.beginPath(); g.roundRect(x0, y0, fw, fh, r); g.clip();
                if (game.tiles) {
                    const cw = TILE * s, ch = TILE * s * 0.78;
                    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { const t = game.tiles[y * COLS + x]; if (t >= 0) { g.fillStyle = COLOURS[t]; g.beginPath(); g.roundRect(x0 + x * cw - 1.5, y0 + y * ch - 1.5, cw + 3, ch + 3, cw * 0.4); g.fill(); } }
                } else { g.fillStyle = dot; for (let y = 1; y < 9; y += 1.6) for (let x = 1; x < 16; x += 1.6) { const [a, b] = at(x + (y % 3.2 > 1.6 ? 0.8 : 0), y); g.beginPath(); g.ellipse(a, b, s * 0.1, s * 0.07, 0, 0, 7); g.fill(); } }
                g.fillStyle = '#7A5036'; for (const [hx, hy] of holes) { const [a, b] = at(hx, hy); g.beginPath(); g.ellipse(a, b, s * 0.36, s * 0.2, 0, 0, 7); g.fill(); }
                g.restore();
            }
            const things = [...game.lumis.filter(l => !l.away).map(l => ({ y: l.y, go: () => body(game, l, time, secret) })), ...game.stars.map(p => ({ y: p.y, go: () => falling(p, time) }))].sort((a, b) => a.y - b.y);
            for (const t of things) t.go();
            for (const l of game.lumis) if (l.away) { const [a, b] = at(l.x, l.y, 2 + (1.6 - l.away) * 2); g.globalAlpha = 0.9; lumi(g, a, b, s * 0.8, COLOURS[l.i], { mood: 'dizzy' }); g.strokeStyle = '#ffffffcc'; g.lineWidth = 3; g.beginPath(); g.arc(a, b - s * 0.15, s * 0.8, 0, 7); g.stroke(); g.globalAlpha = 1; }
            sparks(dt);
        },
        portrait(canvas_, colour, mood) { const c = canvas_.getContext('2d'); c.clearRect(0, 0, canvas_.width, canvas_.height); lumi(c, canvas_.width / 2, canvas_.height * 0.66, canvas_.width * 0.62, colour, { mood }); },
    };

    function sparks(dt) {
        bits = bits.filter(b => (b.t -= dt) > 0);
        for (const b of bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.vz -= 14 * dt; b.z = Math.max(0, b.z + b.vz * dt); const [a, c] = at(b.x, b.y, b.z); g.fillStyle = b.colour; g.globalAlpha = Math.min(1, b.t * 3); g.beginPath(); g.arc(a, c, s * 0.12, 0, 7); g.fill(); }
        g.globalAlpha = 1;
    }
    function cloud(game, floor, rim, time) {
        for (const [dy, colour] of [[0.5, rim], [0, floor]]) {
            g.fillStyle = colour;
            const [cx, cy] = at(W / 2, H / 2), rx = game.cloud * s, ry = rx / 1.5 * 0.78;
            g.beginPath(); g.ellipse(cx, cy + dy * s, rx, ry, 0, 0, 7); g.fill();
            for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, k = 1 + (calm ? 0 : Math.sin(time * 1.5 + i) * 0.04); g.beginPath(); g.ellipse(cx + Math.cos(a) * rx * 0.94, cy + dy * s + Math.sin(a) * ry * 0.92, s * 0.85 * k, s * 0.6 * k, 0, 0, 7); g.fill(); }
        }
    }
    function falling(p, time) {
        const [a, b] = at(p.x, p.y), [, c] = at(p.x, p.y, p.z), big = p.worth > 1 ? 0.42 : 0.28;
        g.fillStyle = `rgba(0,0,0,${0.28 - Math.min(0.2, p.z * 0.022)})`; g.beginPath(); g.ellipse(a, b + s * 0.1, s * big * 1.1, s * big * 0.6, 0, 0, 7); g.fill();
        if (p.t > 7.4 && Math.floor(time * 8) % 2) return;
        star(g, a, c - s * 0.1, s * big, p.worth > 1 ? '#FF7A9C' : '#FFC93C', calm ? 0 : time * 1.5);
    }
    function body(game, l, time, secret) {
        const [a, b] = at(l.x, l.y), [, c] = at(l.x, l.y, l.z), run = Math.hypot(l.vx, l.vy), hop = calm ? 0 : Math.abs(Math.sin(time * 11 + l.i)) * Math.min(1, run / 5) * 0.16;
        g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(a, b + s * 0.3, s * 0.6, s * 0.24, 0, 0, 7); g.fill();
        if (secret.has(l.i)) { g.strokeStyle = `hsl(${220 - l.warm * 215} 90% 58%)`; g.lineWidth = s * (0.08 + l.warm * 0.14); g.beginPath(); g.ellipse(a, b + s * 0.3, s * 0.85, s * 0.42, 0, 0, 7); g.stroke(); }
        const mood = l.dizzy ? 'dizzy' : game.over ? (l.score === Math.max(...game.lumis.map(o => o.score)) ? 'happy' : '') : l.act > 0 ? 'happy' : '';
        lumi(g, a, c - hop * s, s * 1.05, COLOURS[l.i], { face: l.face, mood, tilt: calm ? 0 : l.vx * 0.022, squash: l.act > 0 ? 0.12 : 0, mouth: l.dizzy > 0 });
        tag(l.name, a, c - s * 1.02);
    }
    function tag(name, x, y) {
        g.font = '700 14px Figtree, "Segoe UI", system-ui, sans-serif'; g.textAlign = 'center';
        const half = g.measureText(name).width / 2 + 8;
        g.fillStyle = '#ffffffe6'; g.beginPath(); g.roundRect(x - half, y - 15, half * 2, 21, 11); g.fill();
        g.fillStyle = INK; g.fillText(name, x, y);
    }
    function race(game, time) {
        const top = h * 0.2, lane = (h * 0.72) / 4, from = Math.max(70, w * 0.09), to = w - Math.max(80, w * 0.1);
        game.lumis.forEach((l, i) => {
            const y = top + lane * i, x = from + (to - from) * l.run / 100, base = y + lane * 0.62;
            g.fillStyle = '#C3D6F2'; g.beginPath(); g.roundRect(20, y + 8, w - 40, lane - 8, 26); g.fill();
            g.fillStyle = '#fff'; g.beginPath(); g.roundRect(20, y, w - 40, lane - 8, 26); g.fill();
            g.strokeStyle = COLOURS[i] + '66'; g.lineWidth = 12; g.lineCap = 'round'; if (l.run > 0.5) { g.beginPath(); g.moveTo(from, base + 14); g.lineTo(x, base + 14); g.stroke(); }
            for (let k = 0; k < 4; k++) { g.fillStyle = k % 2 ? '#1C1C1E' : '#FFC93C'; g.fillRect(to + 34, y + 12 + k * (lane - 32) / 4, 10, (lane - 32) / 4); }
            const hop = calm || !l.vx ? 0 : Math.abs(Math.sin(time * 13 + i)) * Math.min(1, l.vx / 5) * lane * 0.14, size = Math.min(lane * 0.62, 90);
            g.fillStyle = 'rgba(0,0,0,.14)'; g.beginPath(); g.ellipse(x, base + size * 0.3, size * 0.6, size * 0.16, 0, 0, 7); g.fill();
            lumi(g, x, base - hop, size, COLOURS[i], { face: 1, mood: l.done || l.vx > 5 ? 'happy' : '', tilt: calm ? 0 : Math.min(0.2, l.vx * 0.03), squash: l.act > 0 ? 0.08 : 0 });
            tag(l.name, x, base - hop - size * 0.86);
            if (l.done) star(g, x - size, base - size * 0.2, size * 0.2);
        });
    }
}
