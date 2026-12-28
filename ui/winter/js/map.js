// The map of the realms: an old paper map with a road drawn between the places. The same map lies wide on a PC and stands
// tall on a phone. Places that are not open yet say what opens them.
import { ORDER, LANDS, OPENS, open, shards } from './realm/lands.js';
import { nextPlace } from './guide.js';
const NS = 'http://www.w3.org/2000/svg';
// place: [x, y lying down, x, y standing up], in percent
const AT = { village: [48, 47, 50, 44], forest: [31, 30, 22, 31], harbor: [13, 56, 20, 58], hollow: [33, 72, 42, 76], frost: [67, 70, 78, 68], peaks: [57, 13, 52, 20], workshop: [78, 38, 80, 38], sky: [87, 11, 82, 9], lost: [14, 11, 22, 8] };
const ROADS = [['village', 'forest'], ['village', 'harbor'], ['village', 'hollow'], ['village', 'frost'], ['village', 'peaks'], ['peaks', 'workshop'], ['workshop', 'sky'], ['forest', 'lost']];
// a small ink drawing for each, in a 48 by 48 box
const INK = {
    village: 'M8 40V24l10-9 10 9v16zM28 40V28l7-7 7 7v12zM15 40v-8h6v8M24 8l1.4 3.2 3.4.3-2.6 2.2.8 3.4', forest: 'M15 40v-5M15 35H5l6-9H7l8-13 8 13h-4l6 9zM34 41v-4M34 37h-9l6-8h-3l6-11 7 11h-3l5 8z', harbor: 'M20 40l3-26h5l3 26zM21 14h9v-5h-9zM25.500 9V6M31 11l12-4M31 12l12 3M5 43c4-3 7-3 10 0s7 3 10 0 7-3 10 0 5 3 8 1',
    hollow: 'M10 41V23l14-11 14 11v18zM20 41V31h8v10M24 12c0-6 8-6 8-1M14 26a2 2 0 104 0 2 2 0 10-4 0M30 26a2 2 0 104 0 2 2 0 10-4 0', frost: 'M24 5v38M8 14l32 20M40 14L8 34M19 9l5 5 5-5M19 39l5-5 5 5M9 20l6-1-1-6M39 28l-6 1 1 6M39 20l-6-1 1-6M9 28l6 1-1 6', peaks: 'M3 41l15-28 8 14 5-8 14 22zM12 24l6 3 5-4M27 25l4 3 4-2',
    workshop: 'M24 15a9 9 0 100 18 9 9 0 000-18M24 21a3 3 0 100 6 3 3 0 000-6M24 9v6M24 33v6M9 24h6M33 24h6M13 13l5 5M30 30l5 5M35 13l-5 5M18 30l-5 5', sky: 'M10 34c-7 0-7-10 0-10 0-9 13-11 16-3 7-3 12 4 9 8 5 1 4 6 0 6zM36 6l1.500 4 4 .3-3 2.600 1 4-3.500-2.200-3.500 2.200 1-4-3-2.600 4-.3', lost: 'M8 41V17l5 4 5-4v24zM30 41V17l5 4 5-4v24zM18 41V26h12v15M21 41v-8h6v8M17 11l3 3 4-6 4 6 3-3-1 8H18z',
};
export function createMap({ settings, $, go, close, save }) {
    const board = $('realms'), svg = document.createElementNS(NS, 'svg'), nodes = {}; svg.setAttribute('viewBox', '0 0 100 100'); svg.setAttribute('preserveAspectRatio', 'none'); svg.setAttribute('aria-hidden', 'true'); board.append(svg);
    for (const id of ['village', ...ORDER]) {
        const b = document.createElement('button'), i = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path'), n = document.createElement('b'), s = document.createElement('small'), [x, y, u, v] = AT[id]; i.setAttribute('viewBox', '0 0 48 48'); i.setAttribute('aria-hidden', 'true'); p.setAttribute('d', INK[id]); i.append(p); b.type = 'button';
        b.style.cssText = `--x:${x}%;--y:${y}%;--u:${u}%;--v:${v}%`; n.textContent = id === 'village' ? 'Evergreen Village' : LANDS[id].name; b.append(i, n, s); board.append(b); nodes[id] = { b, n, s }; b.addEventListener('click', () => { if (open(id, settings)) go(id); else { s.textContent = OPENS[id][1]; b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); } });
    }
    function roads() {
        const tall = matchMedia('(max-aspect-ratio: 1/1)').matches, o = tall ? 2 : 0; svg.textContent = '';
        for (const [a, b] of ROADS) { if (b === 'lost' && !open('lost', settings) && shards(settings) < 7) continue; const [x0, y0] = AT[a].slice(o), [x1, y1] = AT[b].slice(o), p = document.createElementNS(NS, 'path'), mx = (x0 + x1) / 2 + (y1 - y0) * 0.14, my = (y0 + y1) / 2 - (x1 - x0) * 0.14; p.setAttribute('d', `M${x0} ${y0}Q${mx} ${my} ${x1} ${y1}`); p.setAttribute('class', open(b, settings) ? 'road' : 'road shut'); svg.append(p); }
    }
    addEventListener('resize', () => { if (!$('map').hidden) roads(); });
    function fill(here) {
        roads(); const next = nextPlace(settings), n = shards(settings); $('shards').textContent = settings.log.includes('home') ? 'The Winterlight is home.' : settings.log.includes('lost-shard') ? 'You are carrying the Winterlight Heart. Take it to the village tree.' : `Star Fragments: ${n} of 7`;
        for (const id in nodes) {
            const { b, s } = nodes[id], can = open(id, settings), hidden = id === 'lost' && !can, done = settings.log.includes(id + '-shard'), L = LANDS[id]; b.hidden = hidden; b.className = 'place' + (can ? '' : ' shut') + (done ? ' done' : '') + (id === here ? ' here' : '') + (id === next && id !== here ? ' next' : '');
            const notes = L ? L.notes.filter((_, i) => settings.log.includes(`${id}-n${i}`)).length : 0; s.textContent = id === here ? (id === next && id !== 'village' ? 'You are here. Its light is still hidden' : 'You are here') : id === next ? 'Go here next' : !can ? OPENS[id][1] : id === 'village' ? 'The lamps are lit' : done ? (notes === 10 ? 'All found, song and all' : `Light found, ${notes} of 10 notes`) : settings.log.includes(id + '-seen') ? 'Not finished yet' : 'New';
        }
        $('roam').checked = settings.roam;
    }
    $('roam').addEventListener('change', () => { settings.roam = $('roam').checked; save(); fill(at); }); let at = 'village';
    $('mapDone').addEventListener('click', close);
    return { fill(here) { at = here; fill(here); }, first: () => nodes[at].b };
}
