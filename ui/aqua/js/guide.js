// The strip compass, the round map and the little clock on the HUD.
import { seabedMap, AREA } from './journal.js';
import { SKYISLES } from './skyland.js';
const TAU = Math.PI * 2, PX = 2;   // compass: pixels for each degree
// Which way the camera looks, clockwise from north, 0 to 360. North is -z, east is +x
export const headingOf = yaw => (((-yaw * 180 / Math.PI) % 360) + 360) % 360;
export const bearingTo = (from, to) => (((Math.atan2(to.x - from.x, -(to.z - from.z)) * 180 / Math.PI) % 360) + 360) % 360;
export const turnTo = (a, b) => ((b - a + 540) % 360) - 180;   // from a to b the short way, -180 to 180
export const clockText = h => { const m = Math.floor(((h % 24 + 24) % 24) * 6) * 10; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
const SUN = '<circle cx="12" cy="12" r="4.6"/><path d="M12 2.5v2.6M12 18.900v2.600M2.500 12h2.600M18.900 12h2.600M5.300 5.300l1.800 1.800M16.900 16.900l1.800 1.800M18.700 5.300l-1.800 1.800M7.100 16.900l-1.800 1.800"/>', MOON = '<path d="M19 14.500A8 8 0 0 1 9.500 5a8 8 0 1 0 9.500 9.500z"/>', CLOUD = 'M7 17.500h10a3.700 3.700 0 0 0 .4-7.400A5.500 5.500 0 0 0 7 9.200a4.200 4.200 0 0 0 0 8.300z';
export const skyIcon = (kind, night) => ({ cloudy: `<path d="${CLOUD}"/>`, rain: `<path d="${CLOUD}" transform="translate(0 -3)"/><path d="M8.500 17.500l-1 3M12.500 17.500l-1 3M16.500 17.500l-1 3"/>`, storm: `<path d="${CLOUD}" transform="translate(0 -3)"/><path d="M13 15.500l-3 3.500h3.500l-2 3"/>`, mist: '<path d="M4 8h13M7 12h13M4 16h12"/>', stars: '<path d="M14.500 4l1.500 3.600 3.800.3-2.900 2.500.9 3.800-3.300-2-3.300 2 .9-3.800-2.900-2.500 3.800-.3zM9 14l-5 5M12 16.500l-3 3"/>' }[kind] || (night ? MOON : SUN));

export function createGuide({ compass, map, clock }) {
    const strip = compass.querySelector('.strip'), star = compass.querySelector('.goal'), g = map.getContext('2d'), names = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
    for (let d = -360; d <= 720; d += 15) { const i = document.createElement('i'), n = names[(d + 720) % 360]; i.style.left = d * PX + 'px'; if (n) { i.textContent = n; i.className = n.length === 1 ? 'main' : 'half'; } strip.append(i); }
    // sizes are read when they change, never while drawing: asking for them makes the browser lay the page out again
    let wait = 0, said = '', bed = null, half = 100, wide = 0, turned = '', starred = ''; const sizes = new ResizeObserver(() => { half = compass.clientWidth / 2 - 13; wide = map.clientWidth; }); sizes.observe(compass); sizes.observe(map);
    return {
        // me: Lumi. yaw: the camera's. goal: where the errand is, or nothing. pins: [x, z, colour, size]
        update(dt, { me, yaw, goal, pins, hour, kind, night, aloft }) {
            const head = headingOf(yaw); { const t = `translateX(${Math.round(-head * PX)}px)`; if (t !== turned) strip.style.transform = turned = t; }
            if (star.hidden !== !goal) star.hidden = !goal; if (goal) { const off = Math.max(-half, Math.min(half, turnTo(head, bearingTo(me, goal)) * PX)); const t = `translateX(${Math.round(off)}px)`; if (t !== starred) star.style.transform = starred = t; }
            if ((wait -= dt) > 0 || map.hidden) return; wait = 0.1;
            const now = clockText(hour) + kind + (night ? 1 : 0); if (now !== said) { said = now; clock.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${skyIcon(kind, night)}</svg><span>${clockText(hour)}</span>`; }
            if (!wide) return; const size = Math.round(wide * Math.min(2, devicePixelRatio || 1)); if (map.width !== size) map.width = map.height = size;
            bed = bed || seabedMap(); const c = size / 2, R = c * 0.86, k = R / 34, a = head * Math.PI / 180, u = bed.width / (AREA.x1 - AREA.x0);
            g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, size, size); g.save(); g.beginPath(); g.arc(c, c, R, 0, TAU); g.clip(); g.fillStyle = '#0B4A66'; g.fillRect(0, 0, size, size);
            g.translate(c, c); g.rotate(-a); g.scale(k, k); g.translate(-me.x, -me.z); g.imageSmoothingEnabled = true; g.drawImage(bed, AREA.x0, AREA.z0, bed.width / u, bed.height / u);
            if (aloft) { g.fillStyle = 'rgba(214,242,250,.72)'; g.fillRect(me.x - 60, me.z - 60, 120, 120); for (const i of SKYISLES) { g.fillStyle = '#6DBB5C'; g.beginPath(); g.arc(i.x, i.z, i.r || i.rx || 6, 0, TAU); g.fill(); } }
            const dot = (x, z, r, color) => { g.beginPath(); g.arc(x, z, r, 0, TAU); g.fillStyle = color; g.fill(); g.lineWidth = 0.7; g.strokeStyle = '#fff'; g.stroke(); };
            for (const [x, z, color, r] of pins) dot(x, z, r, color); g.restore();
            g.lineWidth = size * 0.022; g.strokeStyle = 'rgba(255,255,255,.88)'; g.beginPath(); g.arc(c, c, R, 0, TAU); g.stroke();
            const rim = (deg, r) => [c + Math.sin(deg * Math.PI / 180) * r, c - Math.cos(deg * Math.PI / 180) * r];
            { const [x, y] = rim(-head, R); g.fillStyle = '#0B3F55'; g.beginPath(); g.arc(x, y, size * 0.066, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.font = `800 ${Math.round(size * 0.092)}px 'Segoe UI', system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('N', x, y + size * 0.004); }
            if (goal) { const d = Math.hypot(goal.x - me.x, goal.z - me.z) * k, [x, y] = rim(bearingTo(me, goal) - head, Math.min(d, R * 0.93)), r = size * 0.07; g.fillStyle = '#FFD23E'; g.strokeStyle = '#6B3A00'; g.lineWidth = size * 0.014; g.beginPath(); for (let i = 0; i < 10; i++) { const q = i * Math.PI / 5, s = i % 2 ? r * 0.48 : r; g[i ? 'lineTo' : 'moveTo'](x + Math.sin(q) * s, y - Math.cos(q) * s); } g.closePath(); g.stroke(); g.fill(); }
            g.save(); g.translate(c, c); g.rotate(Math.PI - me.yaw - a); const s = size * 0.07; g.fillStyle = '#FFD23E'; g.strokeStyle = '#412402'; g.lineWidth = size * 0.014; g.beginPath(); g.moveTo(0, -s); g.lineTo(s * 0.72, s * 0.8); g.lineTo(0, s * 0.4); g.lineTo(-s * 0.72, s * 0.8); g.closePath(); g.stroke(); g.fill(); g.restore();
        },
    };
}
