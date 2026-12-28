// Lumi's journal: errands, creatures, finds and a map of where it has been.
import { floorAt, PARTS, IRON, COINS, PEOPLE, HOUSES, rocks, CAVES, JETTY, LANDING } from './world.js';
import { blocks, domes, WHEELS } from './city.js';
import { HALLS, TUNNELS, GEMS } from './caves.js';
import { HUTS, CATCH, STONES, LANTERNS } from './tropics.js';
import { FRIENDS, comes, looks, LOOKS_HOW, RACES, clockOf } from './extras.js';
import { QUESTS, NAMES, WHO, RELICS, MAPS, CREATURES, PLACES, BADGES, GIFTS, PAGE_TEXT, OWN_WORDS, GEM_TEXT, errand } from './story.js';

const el = (tag, className = '', text = '') => { const e = document.createElement(tag); if (className) e.className = className; if (text) e.textContent = text; return e; };
const button = (text, className, act) => { const b = el('button', className, text); b.type = 'button'; b.addEventListener('click', act); return b; };
const PAGES = [['errands', 'Errands'], ['creatures', 'Creatures'], ['finds', 'Finds'], ['company', 'Company'], ['album', 'Album'], ['map', 'Map']];

// game: { facts(), settings, save(), picture(kind, id) → a small canvas, lumi() → { x, z, yaw }, shells }
export function createJournal(tabs, page, game) {
    let open = 'errands', chosen = 'sun';
    const names = Object.fromEntries(CREATURES.map(c => [c.id, c.name]));
    for (const [id, name] of PAGES) { const b = button(name, '', () => show(id)); b.setAttribute('role', 'tab'); b.id = 'tab-' + id; b.setAttribute('aria-controls', 'page'); tabs.append(b); }
    tabs.addEventListener('keydown', e => { const step = { ArrowRight: 1, ArrowLeft: -1 }[e.code]; if (!step) return; show(PAGES[(PAGES.findIndex(p => p[0] === open) + step + PAGES.length) % PAGES.length][0]); tabs.querySelector('[aria-selected="true"]').focus(); });

    const draw = {
        errands(s) {
            const now = errand(s, game.settings.follow), on = QUESTS.filter(q => s.has('on:' + q.id) && !s.has('done:' + q.id)), done = QUESTS.filter(q => s.has('done:' + q.id));
            if (!on.length) page.append(el('p', 'big', now ? now.title + '.' : 'Every errand is done. The reef is lucky to have you.'));
            for (const q of on) {
                const row = el('div', 'errand' + (now && now.id === q.id ? ' on' : '')), text = el('div');
                text.append(el('h3', '', q.title), el('p', '', q.ready(s) && !OWN_WORDS.includes(q.id) ? `Go back to ${NAMES[q.to]}` : q.goal(s)), el('p', 'from', `For ${NAMES[q.to]}`));
                row.append(text);
                if (on.length > 1) row.append(now && now.id === q.id ? el('b', '', 'Following') : button('Follow', '', () => { game.settings.follow = q.id; game.save(); show('errands'); }));
                page.append(row);
            }
            if (done.length) { page.append(el('h3', 'under', 'Done')); for (const q of done) page.append(el('p', 'done', q.title)); }
            const met = Object.keys(WHO).filter(id => s.has('met:' + id));
            if (met.length) { page.append(el('h3', 'under', 'Friends')); const list = el('div', 'friends'); for (const id of met) { const f = el('div'), t = el('div'); t.append(el('b', '', NAMES[id]), el('span', '', WHO[id])); f.append(game.picture('person', id), t); list.append(f); } page.append(list); }
        },
        creatures(s) {
            const wrap = el('div', 'creatures'), grid = el('div', 'grid'), about = el('div', 'about');
            if (!s.has('saw:' + chosen)) chosen = (CREATURES.find(c => s.has('saw:' + c.id)) || CREATURES[0]).id;
            for (const c of CREATURES) {
                const seen = s.has('saw:' + c.id), b = button('', 'creature' + (seen ? '' : ' unknown'), () => { chosen = c.id; show('creatures'); page.querySelector('.creature.on').focus(); });
                b.setAttribute('aria-label', seen ? names[c.id] : 'Not met yet'); b.classList.toggle('on', c.id === chosen); b.append(game.picture('creature', c.id)); grid.append(b);
            }
            const c = CREATURES.find(x => x.id === chosen), seen = s.has('saw:' + c.id);
            about.append(game.picture('creature', c.id), el('h3', '', seen ? c.name : 'Not met yet'), el('p', 'from', `${c.region}, ${c.rarity.toLowerCase()}`), el('p', '', seen ? c.text : 'Come close, without rushing, to add it to the journal.'));
            about.classList.toggle('unknown', !seen);
            wrap.append(grid, about); page.append(el('p', 'tally', `${s.saw} of ${CREATURES.length} creatures met`), wrap);
        },
        finds(s) {
            const row = el('div', 'relics');
            for (const [key, r] of Object.entries(RELICS)) { const have = s.has('relic:' + key), f = el('div', have ? '' : 'unknown'); f.append(game.picture('relic', key), el('h3', '', have ? r.name : 'Still lost'), el('p', '', have ? r.text : '')); row.append(f); }
            page.append(row);
            const maps = Object.entries(MAPS).filter(([k]) => s.has('map:' + k));
            if (maps.length) { page.append(el('h3', 'under', 'Maps')); for (const [k, m] of maps) { const have = s.has('relic:' + m.relic), p = el('p', have ? 'done' : '', ''); p.append(el('b', '', m.name + '. '), have ? 'You dug here.' : m.clue); page.append(p); } }
            const own = Object.entries(GIFTS).filter(([k]) => s.has(k));
            page.append(el('h3', 'under', 'Things to use'));
            const kit = el('div', 'badges'), item = (name, text, key) => { const d = el('div', 'got'); d.append(el('b', '', name + (key ? ` (${key})` : '')), el('span', '', text)); kit.append(d); };
            item('Little boat', 'Waits at the jetty. Quick over the water, and it always finds its way back to you.', 'E'); for (const [, g] of own) item(g.name, g.text, g.key); page.append(kit);
            const kept = [[s.parts, PARTS.length, 'submarine parts'], [s.irons, IRON.length, 'lumps of sea iron'], [s.coins, COINS.length, 'old coins'], [s.wheels, WHEELS.length, 'tide wheels turning'], [s.stones, STONES.length, 'stones out of the brook'], [s.lanterns, LANTERNS.length, 'paper lanterns'], [s.blooms, 5, 'deepflowers awake'], [s.pieces, 4, 'pieces of the star dial'], [s.bells, 3, 'cloud bells rung'], [s.skies, 6, 'pieces of the sky']].filter(k => k[0]);
            if (kept.length) page.append(el('p', 'tally', kept.map(([n, of, what]) => `${n} of ${of} ${what}`).join(', ')));
            if (s.pages) { page.append(el('h3', 'under', 'Stone pages')); PAGE_TEXT.forEach(([name, text], i) => { const p = el('p'); p.append(el('b', '', name + '. '), s.has('page:' + i) ? text : 'Not found yet.'); page.append(p); }); }
            if (s.gems) { page.append(el('h3', 'under', 'Rare crystals')); GEM_TEXT.forEach(([name, text], i) => { const p = el('p'); p.append(el('b', '', s.has('gem:' + i) ? name + '. ' : 'Not found yet. '), s.has('gem:' + i) ? text : ''); page.append(p); }); }
            if (s.fish) { page.append(el('h3', 'under', 'Friends on the ribbon')); for (const [id, f] of Object.entries(CATCH)) { const p = el('p'), have = s.has('fish:' + id); p.append(el('b', '', have ? f.name + '. ' : 'Not met yet. '), have ? f.text : ''); page.append(p); } }
            page.append(el('h3', 'under', 'Shells'), el('p', '', `${game.shellCount.map(([name, n], a) => `${s.area[a]} of ${n} ${name}`).join(', ')}`));
            page.append(el('h3', 'under', 'Badges')); const list = el('div', 'badges');
            for (const b of BADGES) { const got = b.done(s), d = el('div', got ? 'got' : ''); d.append(el('b', '', b.name), el('span', '', b.how)); list.append(d); }
            page.append(list);
        },
        company(s) {
            const set = (id, look) => { game.settings.friend = id; game.settings.look_ = look; game.save(); show('company'); }, wrap = el('div', 'company'), open_ = looks(s);
            page.append(el('p', 'big', 'Who swims along?'));
            for (const f of FRIENDS) {
                const have = comes(f, s), on = have && game.settings.friend === f.id, row = el('div', 'pal' + (on ? ' on' : have ? '' : ' unknown')), text = el('div'), look = on ? game.settings.look_ : 0;
                text.append(el('h3', '', have ? f.name : 'Not met yet'), el('p', 'from', have ? f.kind : f.how), el('p', '', have ? f.text : ''));
                if (have) { const pick = el('div', 'looks'); f.colors.forEach(([name], i) => { const b = button(name, on && look === i ? 'primary' : '', () => set(f.id, i)); b.disabled = i >= open_; if (b.disabled) b.title = LOOKS_HOW[i]; pick.append(b); }); if (on) pick.append(button('Rest a while', '', () => set('', 0))); text.append(pick); }
                row.append(game.picture('friend', `${f.id}/${look}`), text); wrap.append(row);
            }
            page.append(wrap); if (open_ < 3) page.append(el('p', 'tally', `More colours: ${LOOKS_HOW.slice(open_).join(', ').toLowerCase()}`));
            page.append(el('h3', 'under', 'Races with Zip')); for (const [i, r] of RACES.entries()) { const p = el('p'), best = game.settings.best[i]; p.append(el('b', '', r.name + '. '), best ? `Your best is ${clockOf(best)}` : ['Starts under the little flags in the lagoon.', 'Starts at the edge of the Forgotten Ocean.', 'Starts on the Crown of the Skywater Islands. Bring the leaf glider.'][i]); page.append(p); }
        },
        album() {
            const all = game.settings.photos; if (!all.length) { page.append(el('p', 'big', 'No pictures yet.'), el('p', '', 'Press O anywhere to take out the camera.')); return; }
            const wrap = el('div', 'album'); all.forEach((text, i) => { const cut = text.indexOf('|'), f = el('figure'), img = el('img'), cap = el('figcaption'); img.src = text.slice(cut + 1); img.alt = `Picture ${i + 1}, ${text.slice(0, cut)}`; cap.append(el('span', '', text.slice(0, cut)), button('Take out', '', () => { all.splice(i, 1); game.save(); show('album'); })); f.append(img, cap); wrap.append(f); }); page.append(wrap, el('p', 'tally', `${all.length} of 8 pictures. The oldest makes room for a new one`));
        },
        map(s) {
            const c = document.createElement('canvas'); c.className = 'map'; c.setAttribute('role', 'img');
            const been = PLACES.filter(p => s.has('place:' + p.id)); c.setAttribute('aria-label', been.length ? 'Map. Places found: ' + been.map(p => p.name).join(', ') : 'Map. No places found yet');
            drawMap(c, s, game); page.append(c, el('p', 'tally', `${been.length} of ${PLACES.length} places found. B is the boat${s.has('sub') ? ', S is the submarine' : ''}`));
        },
    };
    function show(id = open) {
        open = id;
        for (const b of tabs.children) { const on = b.id === 'tab-' + id; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; }
        page.setAttribute('aria-labelledby', 'tab-' + id); page.className = 'page-' + id; page.textContent = ''; page.scrollTop = 0;
        draw[id](game.facts());
    }
    return { show, name(id, name) { names[id] = name; CREATURES.find(c => c.id === id).name = name; } };
}

// Seen from above, north up: the islands at the top, then the beach, the deep sea at the bottom. Mist lies over what has not been visited
export const AREA = { x0: -128, x1: 126, z0: -126, z1: 128 };
let seabed = null;
// The whole sea bed from above, half a metre to a dot, drawn once
export function seabedMap() {
    if (seabed) return seabed;
        seabed = document.createElement('canvas'); seabed.width = (AREA.x1 - AREA.x0) * 2; seabed.height = (AREA.z1 - AREA.z0) * 2;
        const q = seabed.getContext('2d'), d = q.createImageData(seabed.width, seabed.height), tone = [[1.4, 126, 190, 96], [0.5, 246, 224, 170], [0, 250, 235, 196], [-0.4, 150, 226, 220], [-5, 70, 186, 200], [-9, 40, 140, 172], [-15, 22, 92, 132], [-26, 16, 72, 110], [-46, 8, 30, 62]];
        for (let j = 0; j < seabed.height; j++) for (let i = 0; i < seabed.width; i++) {
            const y = floorAt(AREA.x0 + i / 2, AREA.z0 + j / 2); let n = 0; while (n < tone.length - 2 && y < tone[n + 1][0]) n++;
            const a = tone[n], b = tone[n + 1], u = Math.min(1, Math.max(0, (a[0] - y) / (a[0] - b[0]))), o = (j * seabed.width + i) * 4;
            for (let m = 0; m < 3; m++) d.data[o + m] = a[m + 1] + (b[m + 1] - a[m + 1]) * u; d.data[o + 3] = 255;
        }
        q.putImageData(d, 0, 0);
    return seabed;
}
function drawMap(c, s, game) {
    const k = 6, w = (AREA.x1 - AREA.x0) * k, h = (AREA.z1 - AREA.z0) * k, g = c.getContext('2d');
    c.width = w; c.height = h;
    const px = (x, z) => [(x - AREA.x0) * k, (z - AREA.z0) * k];
    seabedMap();
    g.drawImage(seabed, 0, 0, w, h);
    const been = PLACES.filter(p => s.has('place:' + p.id)), me = game.lumi(), dot = (x, z, r, color) => { g.fillStyle = color; g.beginPath(); g.arc(...px(x, z), r, 0, 7); g.fill(); };
    for (const r of rocks) dot(r.x, r.z, r.rx * k * 0.9, 'rgba(52,84,120,.32)');
    // the hollow hill, and its halls as if the top were lifted off
    { const [x, y] = px(CAVES.x, CAVES.z), tone = 'rgba(150,170,232,.95)'; g.fillStyle = '#5E5C8C'; g.beginPath(); g.ellipse(x, y, CAVES.rx * k * 0.94, CAVES.rz * k * 0.94, 0, 0, 7); g.fill(); g.strokeStyle = '#8E8AB6'; g.lineWidth = 6; g.stroke();
        g.fillStyle = g.strokeStyle = tone; g.lineCap = g.lineJoin = 'round'; for (const t of TUNNELS.slice(0, -1)) { g.lineWidth = t.r * 1.7 * k; g.beginPath(); t.points.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...px(p[0], p[2]))); g.stroke(); } for (const h of Object.values(HALLS)) { g.beginPath(); g.ellipse(...px(h.x, h.z), h.rx * k * 0.92, h.rz * k * 0.92, 0, 0, 7); g.fill(); } }
    // the walls and roofs of Atlantis, as if drawn with a ruler
    for (const b of blocks) { const [x, y] = px(b.x, b.z); g.save(); g.translate(x, y); g.rotate(-b.turn); g.fillStyle = 'rgba(244,232,208,.55)'; g.fillRect(-b.hx * k, -b.hz * k, b.hx * 2 * k, b.hz * 2 * k); g.restore(); }
    for (const d of domes) dot(d.x, d.z, d.r * k, '#5FC4BE');
    for (const h of HOUSES) dot(h.x, h.z, h.r * k, '#FFC9B0');
    for (const h of HUTS) dot(h.x, h.z, h.r * 1.3 * k, '#E3B65C');
    g.fillStyle = '#B57A4C'; for (const d of [JETTY, LANDING]) g.fillRect(...px(d.x - d.half, d.z0), d.half * 2 * k, (d.z1 - d.z0) * k);
    game.settings.found.forEach(i => dot(game.shells[i].x, game.shells[i].z, 5, '#FF9FC0'));
    // the mist, with a soft hole for every place visited and one round Lumi
    const mist = document.createElement('canvas'); mist.width = w; mist.height = h; const m = mist.getContext('2d');
    m.fillStyle = 'rgba(12,72,98,.8)'; m.fillRect(0, 0, w, h); m.globalCompositeOperation = 'destination-out';
    for (const p of [...been, { ...me, r: 6 }]) { const [x, y] = px(p.x, p.z), r = (p.r * 1.2 + 11) * k, f = m.createRadialGradient(x, y, r * 0.35, x, y, r); f.addColorStop(0, '#000'); f.addColorStop(1, 'transparent'); m.fillStyle = f; m.fillRect(x - r, y - r, r * 2, r * 2); }
    g.drawImage(mist, 0, 0);
    g.textAlign = 'center'; g.lineJoin = 'round';
    // A name goes under its place, or over it, or further off, wherever no other name is
    const used = [], label = (text, x, y, size) => {
        size = Math.round(size * 1.35); g.font = `800 ${size}px 'Segoe UI', system-ui, sans-serif`; const half = g.measureText(text).width / 2 + 6, px_ = x, py_ = y;
        for (const [ox, oy] of [[0, 38], [0, -18], [half + 16, 9], [-half - 16, 9], [0, 70], [0, -50], [0, 102], [0, -82], [half + 16, 41], [-half - 16, 41], [half + 16, -23], [-half - 16, -23]]) { x = Math.max(half, Math.min(w - half, px_ + ox)); y = py_ + oy; if (used.every(u => Math.abs(u.x - x) > u.half + half || Math.abs(u.y - y) > (u.size + size) * 0.52)) break; }
        used.push({ x, y, half, size }); g.lineWidth = 6; g.strokeStyle = 'rgba(6,58,82,.75)'; g.strokeText(text, x, y); g.fillStyle = '#fff'; g.fillText(text, x, y);
    };
    for (const [id, p] of Object.entries(PEOPLE)) if (s.has('met:' + id)) { dot(p.x, p.z, 8, '#fff'); dot(p.x, p.z, 5.5, '#FF7A59'); label(NAMES[id], ...px(p.x, p.z), 18); }
    for (const p of been) label(p.name, ...px(p.x, p.z), 23);
    const pin = (p, letter, color) => { const [x, y] = px(p.x, p.z); dot(p.x, p.z, 15, '#fff'); dot(p.x, p.z, 12, color); g.fillStyle = '#fff'; g.font = `800 18px 'Segoe UI', system-ui, sans-serif`; g.fillText(letter, x, y + 6); };
    const ride = game.craft(); pin(ride.boat, 'B', '#E2574C'); if (s.has('sub')) pin(ride.sub, 'S', '#B47A00');
    const now = errand(s, game.settings.follow); if (now && now.at) { const [x, y] = px(now.at.x, now.at.z); g.strokeStyle = '#FFD23E'; g.lineWidth = 5; g.beginPath(); g.arc(x, y, 15, 0, 7); g.stroke(); }
    const [x, y] = px(me.x, me.z); g.save(); g.translate(x, y); g.rotate(Math.PI / 2 - me.yaw); g.fillStyle = '#FFD23E'; g.strokeStyle = '#412402'; g.lineWidth = 3; g.beginPath(); g.moveTo(17, 0); g.lineTo(-11, 11); g.lineTo(-5, 0); g.lineTo(-11, -11); g.closePath(); g.fill(); g.stroke(); g.restore();
}
