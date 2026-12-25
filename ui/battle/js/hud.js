// The fight's interface: health, energy, ultimate, abilities, combo, rival marker and a small map.
import { RULES, ARENA, ROUTES } from './data.js';
import { progress, STEP_BUTTON } from './sim.js';
import { keyName } from './input.js';

const THREE = window.THREE;
const $ = id => document.getElementById(id);
const el = (tag, cls, text) => { const o = document.createElement(tag); if (cls) o.className = cls; if (text !== undefined) o.textContent = text; return o; };
const SLOTS = ['ranged', 'signature', 'special', 'ultimate'];
const WORDS = { light: 'Light', launcher: 'Launch', jump: 'Jump', air: 'Air hit', slam: 'Slam', smash: 'Smash', heavy: 'Heavy' };

export function createHud(settings) {
    // A power combo as the buttons you press. at: how many steps must have landed for that press to be done
    function steps(def, route) {
        const list = [];
        route.steps.forEach((step, i) => {
            if (step === 'air' && route.steps[i - 1] === 'launcher') list.push({ step: 'jump', button: 'jump', at: i });
            list.push({ step, button: STEP_BUTTON[step], at: i + 1 });
        });
        return list;
    }
    function chips(def, route) {
        return steps(def, route).map(s => {
            const item = el('li');
            item.append(el('kbd', '', keyName(settings.keys[s.button][0])), el('span', '', WORDS[s.step] || def.moves[s.step].name));
            return item;
        });
    }
    let practice = null;
    function showPractice(def, index) {
        const route = ROUTES[def.id][index];
        practice = { def, index, route, list: steps(def, route), won: 0 };
        $('practiceNext').textContent = `${route.name} (${index + 1} of 2)`;
        $('practiceNext').setAttribute('aria-label', `Practising ${route.name}. Show the other combo`);
        const items = chips(def, route), last = el('li', 'extra');
        last.append(el('kbd', '', keyName(settings.keys.ultimate[0])), el('span', '', 'Overdrive'));
        $('practice').querySelector('ol').replaceChildren(...items, last);
        $('practice').hidden = false;
    }
    $('practiceNext').addEventListener('click', () => { if (practice) showPractice(practice.def, 1 - practice.index); $('c').focus(); });

    function lightUp(dt, match) {
        const [me, foe] = match.fighters, p = practice;
        if (me.finished && me.moveKey !== '') p.won = Math.max(p.won, match.tick <= me.overUntil ? 1.6 : p.won);
        if (me.over) p.won = Math.max(p.won, 0.8);
        p.won = Math.max(0, p.won - dt);
        const live = foe.state === 'stun' || foe.state === 'frozen';
        const done = p.won > 0 ? p.route.steps.length : live ? progress(p.route.steps, me.trail) : 0;
        const items = $('practice').querySelector('ol').children;
        p.list.forEach((s, i) => items[i].classList.toggle('lit', s.step === 'jump' ? done > s.at || (done === s.at && !me.body.grounded) : done >= s.at));
        items[p.list.length].classList.toggle('lit', p.won > 0 && me.over);
        $('practice').classList.toggle('won', p.won > 0);
    }

    let sides = [], slots = [], bannerTimer = 0, comboTimer = 0, finisherTimer = 0, foeBar = null;
    const map = $('map').getContext('2d'), v = new THREE.Vector3();
    const hex = n => '#' + n.toString(16).padStart(6, '0');

    function start(match, colors, goal) {
        sides = match.fighters.map((f, i) => {
            const root = $('side' + i);
            root.textContent = '';
            const face = el('div', 'face'); face.style.background = hex(colors[i]);
            const name = el('div', 'name'); name.append(el('span', '', f.def.name + (i ? ' (rival)' : '')), el('span'));
            const bars = ['hp', 'energy', 'ult'].map(kind => { const b = el('div', 'bar ' + kind); b.append(el('i')); b.setAttribute('aria-label', kind); return b; });
            root.append(face, name, ...bars);
            return { name, bars };
        });
        const me = match.fighters[0];
        $('abilities').textContent = '';
        slots = SLOTS.map(key => {
            const box = el('div', 'ability'), cover = el('i');
            box.append(el('kbd', '', keyName(settings.keys[key][0])), el('span', '', me.def.moves[key].name), cover);
            $('abilities').append(box);
            return { key, box, cover };
        });
        $('bars').textContent = '';
        foeBar = el('div', 'bar hp foe'); foeBar.append(el('i')); $('bars').append(foeBar);
        $('goal').textContent = goal;
        $('combo').hidden = true;
        practice = null;
        $('practice').hidden = true;
        $('practice').classList.remove('won');
        $('finisher').classList.remove('show');
        finisherTimer = bannerTimer = 0;
        $('hud').hidden = false;
    }

    // The name of a power combo, large and on screen while its shot plays
    function finisher(name, kind, seconds = 1.5) {
        const box = $('finisher');
        box.querySelector('small').textContent = kind;
        box.querySelector('b').textContent = name;
        box.classList.add('show');
        finisherTimer = seconds;
        bannerTimer = 0;
    }

    function banner(text, seconds = 1.1) {
        $('banner').textContent = text;
        $('banner').classList.add('show');
        bannerTimer = seconds;
    }

    function combo(hits, damage) {
        $('combo').hidden = false;
        $('combo').querySelector('b').textContent = hits + ' HITS';
        $('combo').querySelector('span').textContent = Math.round(damage) + ' damage';
        comboTimer = 1.4;
    }

    function screen(pos, height, camera) {
        v.set(pos.x, pos.y + height, pos.z).project(camera);
        return v.z < 1 ? { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight } : null;
    }

    function update(dt, match, camera, locked) {
        if ((bannerTimer -= dt) <= 0) $('banner').classList.remove('show');
        if ((comboTimer -= dt) <= 0) $('combo').hidden = true;
        if ((finisherTimer -= dt) <= 0) $('finisher').classList.remove('show');
        match.fighters.forEach((f, i) => {
            const [hp, energy, ult] = sides[i].bars;
            hp.firstChild.style.transform = `scaleX(${f.hp / RULES.hp})`;
            hp.classList.toggle('low', f.hp < 30);
            energy.firstChild.style.transform = `scaleX(${f.energy / RULES.energy})`;
            ult.firstChild.style.transform = `scaleX(${f.ult / RULES.ult})`;
            ult.classList.toggle('full', f.ult >= RULES.ult);
            const status = f.shield > 0 ? 'Shield  ' : f.boost > 0 ? 'Overdrive  ' : '';
            sides[i].name.lastChild.textContent = status + Math.ceil(f.hp);
        });
        const me = match.fighters[0], foe = match.fighters[1];
        if (practice) lightUp(dt, match);
        for (const s of slots) {
            const move = me.def.moves[s.key], cool = move.cooldown ? (me.cool[s.key] || 0) / move.cooldown : 0;
            const wait = s.key === 'ultimate' ? 1 - me.ult / RULES.ult : cool;
            s.cover.style.height = Math.round(wait * 100) + '%';
            s.box.classList.toggle('off', !!move.energy && me.energy < move.energy);
            s.box.classList.toggle('ready', s.key === 'ultimate' && me.ult >= RULES.ult);
        }
        const head = screen(foe.pos, 2.55, camera);
        foeBar.hidden = !head;
        if (head) { foeBar.style.left = head.x + 'px'; foeBar.style.top = head.y + 'px'; foeBar.firstChild.style.transform = `scaleX(${foe.hp / RULES.hp})`; }
        const marker = screen(foe.pos, 3.1, camera);
        $('marker').hidden = !marker || !locked || foe.state === 'ko';
        if (marker) { $('marker').style.left = marker.x + 'px'; $('marker').style.top = marker.y + 'px'; }

        const s = 50 / (ARENA.radius + 3);
        map.clearRect(0, 0, 112, 112);
        map.strokeStyle = '#FFC27A'; map.lineWidth = 2; map.beginPath(); map.arc(56, 56, ARENA.radius * s, 0, 7); map.stroke();
        map.fillStyle = '#8E7FA8'; for (const l of ARENA.ledges) map.fillRect(56 + (l.x - l.hx) * s, 56 + (l.z - l.hz) * s, l.hx * 2 * s, l.hz * 2 * s);
        map.fillStyle = '#7FE9E2'; map.beginPath(); map.arc(56, 56 + ARENA.pad.z * s, 3, 0, 7); map.fill();
        match.fighters.forEach((f, i) => { map.fillStyle = i ? '#FF5A6E' : '#fff'; map.beginPath(); map.arc(56 + f.pos.x * s, 56 + f.pos.z * s, 4.5, 0, 7); map.fill(); });
    }

    // The two combos of a fighter, for the pause menu
    function routes(def) {
        return ROUTES[def.id].map(route => {
            const row = el('div', 'route'), list = el('ol');
            list.append(...chips(def, route));
            row.append(el('b', '', route.name), list);
            return row;
        });
    }

    return { start, update, banner, combo, finisher, routes, practise: def => showPractice(def, 0), hide() { $('hud').hidden = true; } };
}
