// What happens in the glade: how Lumi moves, what Kindle decides to do, and how trust grows.
// Nothing is drawn here. main.js reads this state each frame and plays its events.
import { ARRIVE, DEN, BUSHES, SEED_HOME, EGG_HOME, NEST, EMBERS, KEEPER, BRAZIERS, ARCHES, PLOTS, CARETAKER, MIRROR, HAUNTS, NEVE, RIME, DEN_ICE, BRACKEN, FERN, DEN_LEAF, GALE, VOLT, BEACONS, DEN_STORM, gatesOf, regionOf, heightAt, collide, steer } from './world.js';
import { SPECIES, FIRST } from './species.js';
import { newFlight, takeOff, land, fly } from './flight.js';
import { createPowers } from './powers.js';
import { nextDecor, nextScales, caretakerWords, DECOR, SCALES } from './sanctuary.js';

export const STAGES = [{ at: 0, name: 'Newly discovered' }, { at: 12, name: 'Familiar' }, { at: 34, name: 'Trusting' }, { at: 60, name: 'Bonded' }, { at: 88, name: 'Best companion' }];
export const stageOf = trust => STAGES.reduce((n, s, i) => (trust >= s.at ? i : n), 0);
export const WALK = 4.2, RUN = 8;
export const RIDE_STAGE = 2;  // Kindle carries a friend it trusts
const PET_REACH = 3.3, BABY_REACH = 2.3, REGROW = 25;
const WALKING = ['stroll', 'approach', 'chase', 'fetch', 'follow', 'butterfly', 'welcome', 'brood', 'cuddle'];

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const angle = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const toward = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);

export function createSim(save, random = Math.random) {
    const species = SPECIES[FIRST], temper = species.temper;
    const lumi = { x: ARRIVE.x, z: ARRIVE.z, y: heightAt(ARRIVE.x, ARRIVE.z), yaw: Math.PI, vx: 0, vz: 0, speed: 0, vy: 0, air: 0, berry: false, seed: false, egg: false };
    const home = save.met ? { x: 0, z: -4 } : DEN;
    const dragon = { x: home.x, z: home.z, y: heightAt(home.x, home.z), yaw: save.met ? 0 : -0.7, speed: 0, turn: 0, hop: 0, act: save.met ? 'idle' : 'hide', t: 0, last: 9, mood: 'curious', look: null, following: false };
    const bushes = BUSHES.map(b => ({ ...b, ripe: true, wait: 0 }));
    const seed = { x: SEED_HOME.x, z: SEED_HOME.z, y: heightAt(SEED_HOME.x, SEED_HOME.z) + 0.35, vx: 0, vy: 0, vz: 0, state: 'rest' };  // rest, held, flying, mouth
    const butterfly = { x: -4, z: -6, y: 1.6 };
    // the hatchling, once there is one
    const baby = { x: NEST.x, z: NEST.z + 1.6, y: heightAt(NEST.x, NEST.z + 1.6), yaw: 0, speed: 0, turn: 0, act: 'idle', t: 0, mood: 'happy', look: null };
    // a close friend comes running when you arrive
    if (save.met && stageOf(save.trust) >= 3) { dragon.act = 'welcome'; dragon.mood = 'excited'; }
    const events = [], tired = { pet: 0, treat: 0, fetch: 0, hatch: 0, baby: 0, fly: 0 };
    const flight = newFlight(), embers = EMBERS.map(e => ({ ...e, lit: true }));
    let riding = false, sky = null;
    let haunt = HAUNTS[0], time = 0, calm = 0, idleFor = 0, next = 4, stillFor = 0, warming = 0, brooded = 0, babyNext = 3;

    const kindle = dragon, NEST_LOOK = { x: NEST.x, y: heightAt(NEST.x, NEST.z) + 0.6, z: NEST.z };
    const emit = (type, more) => events.push({ type, ...more });
    // Trust comes from doing things together. Doing the same thing over and over counts for less each time
    function grow(kind, amount) {
        const gain = amount / (1 + tired[kind] * 1.4);
        tired[kind]++;
        const before = stageOf(save.trust);
        save.trust = Math.min(100, save.trust + gain);
        if (stageOf(save.trust) > before) emit('stage', { stage: stageOf(save.trust) });
    }
    function become(act, mood) { if (dragon.act === act) return; dragon.act = act; dragon.t = 0; if (mood) dragon.mood = mood; emit('act', { act }); }
    function meet() {
        if (save.met) return;
        save.met = true; save.trust = Math.max(save.trust, 3);
        become('greet', 'happy'); emit('met');
    }

    const powers = createPowers({ save, lumi, dragon, name: species.name, random, riding: () => riding, trusted: () => stageOf(save.trust) >= RIDE_STAGE, become, emit, grow });

    // --- what Lumi can do right now ------------------------------------------------------------------------
    function near() {
        const bush = bushes.findIndex(b => b.ripe && dist(b, lumi) < 2.4);
        return { dragon: dist(dragon, lumi) < PET_REACH, bush, seed: seed.state === 'rest' && dist(seed, lumi) < 1.8, nest: dist(NEST, lumi) < 2.8, baby: save.egg === 'hatched' && dist(baby, lumi) < BABY_REACH };
    }
    // The one thing the E key does, or ''
    function prompt() {
        if (riding) return '';
        const here = regionOf(lumi.x);
        const friend = friendNear();
        if (friend) return friend.id;
        if (here === 'wildlands' && dist(BRACKEN, lumi) < 3.2) return 'bracken';
        if (here === 'stormreach' && dist(GALE, lumi) < 3.2) return 'gale';
        if (here === 'frostfang' && dist(NEVE, lumi) < 3.2) return 'neve';
        if (ARCHES[here] && save.met && !lumi.egg && dist(ARCHES[here], lumi) < 2.8) return here === 'glade' ? 'enter' : 'leave';
        if (here === 'sanctuary') {
            if (dist(CARETAKER, lumi) < 3) return 'caretaker';
            if (dist(MIRROR, lumi) < 3.2) return 'style';
            if (plotNear() >= 0) return 'decorate';
        }
        if (dist(KEEPER, lumi) < 3.2) return 'talk';
        if (brazierNear() >= 0) return 'light';
        if (powers.prompt()) return 'dance';
        const n = near();
        if (lumi.egg) return n.nest ? 'lay' : '';
        if (lumi.seed) return 'throw';
        if (n.baby && lumi.berry) return 'feedBaby';
        if (n.baby && baby.act !== 'eat' && baby.act !== 'pet') return 'petBaby';
        if (n.dragon && lumi.berry && dragon.act !== 'hide') return 'feed';
        if (!lumi.berry && n.bush >= 0) return 'pick';
        if (n.seed) return 'take';
        if (eggWaiting() && dist(EGG_HOME, lumi) < 2.2) return 'takeEgg';
        if (save.egg === 'nest' && n.nest && !warming) return 'warm';
        if (n.dragon && save.met && !['eat', 'pet'].includes(dragon.act)) return stageOf(save.trust) >= 1 ? 'pet' : 'hello';
        return '';
    }
    function use() {
        const p = prompt();
        if (p === 'enter' || p === 'leave') { passArch(p === 'enter' ? 'glade' : 'sanctuary'); return p; }
        if (p === 'rime') { save.greetings++; emit('greeting', { who: 'rime' }); emit('say', { text: save.greetings === 1 ? 'Rime lowers its long neck and breathes a little frost flower onto your mitten.' : 'Rime hums, low and slow.' }); return p; }
        if (p === 'bracken') { emit('talk', { text: save.fern ? '"Fern is awake, and the forest with it. Say hello, gently."' : '"Three great buds hold the forest asleep, and Fern with it. A good wing gust would shake their pollen loose."' }); return p; }
        if (p === 'fern') { save.fernGreetings++; emit('greeting', { who: 'fern' }); emit('say', { text: save.fernGreetings === 1 ? 'Fern sniffs your mitten, and a tiny flower opens on it.' : 'Fern rumbles, pleased and a little ticklish.' }); return p; }
        if (p === 'gale') { emit('talk', { text: save.volt ? '"Volt is awake and the beacons are singing. Say hello, if you can catch it."' : '"The three sky beacons have gone dark, and Volt sleeps without them. Fly through each ring to light it."' }); return p; }
        if (p === 'volt') { save.voltGreetings++; emit('greeting', { who: 'volt' }); emit('say', { text: save.voltGreetings === 1 ? 'Volt bounces over and bumps your mitten. A tiny spark tickles.' : 'Volt chirps and crackles, ready to race.' }); return p; }
        if (p === 'neve') { emit('talk', { text: neveWords() }); return p; }
        if (p === 'caretaker') { emit('talk', { text: caretakerWords(save, species.name) }); return p; }
        if (p === 'style') {
            save.scales = nextScales(save); emit('style');
            const locked = SCALES.find(s => !s.has(save));
            emit('say', { text: `${species.name} tries ${SCALES.find(s => s.id === save.scales).name} scales.${locked ? ` More to find: ${locked.need}.` : ''}` });
            return p;
        }
        if (p === 'decorate') {
            const i = plotNear(); save.decor[i] = nextDecor(save, i); emit('decorate', { i });
            const piece = DECOR.find(d => d.id === save.decor[i]);
            emit('say', { text: piece ? `${piece.name}. Press E again for something else.` : 'Cleared. Press E to set something here.' });
            return p;
        }
        if (p === 'talk') { save.keeper = true; emit('talk', { text: words() }); return p; }
        if (p === 'dance') { powers.start(); return p; }
        if (p === 'light') {
            const i = brazierNear(), b = BRAZIERS[i];
            if (dist(dragon, b) > 11) { emit('say', { text: `Too cold for mittens. ${species.name} needs to be closer (F to call).` }); return p; }
            dragon.yaw = toward(dragon, b); become('breathe', 'excited'); lightBrazier(i); return p;
        }
        if (p === 'pick') { const b = bushes[near().bush]; b.ripe = false; b.wait = REGROW; lumi.berry = true; emit('pick', { x: b.x, z: b.z }); }
        else if (p === 'feed') { lumi.berry = false; save.treats++; become('eat', 'happy'); meet(); if (dragon.act !== 'eat') become('eat', 'happy'); grow('treat', 7); emit('feed'); }
        else if (p === 'takeEgg') { lumi.egg = true; lumi.berry = false; emit('takeEgg'); emit('say', { text: 'A warm, speckled egg. There is a stone nest near the pond.' }); }
        else if (p === 'lay') { lumi.egg = false; save.egg = 'nest'; emit('lay'); emit('say', { text: 'Snug in the nest. Warm it with your mittens. Friends can help.' }); }
        else if (p === 'warm') { warming = 2.5; warm(9); emit('warm'); }
        else if (p === 'petBaby') { babyBecome('pet', 'love'); care(5); emit('petBaby'); }
        else if (p === 'feedBaby') { lumi.berry = false; babyBecome('eat', 'happy'); care(9); emit('feedBaby'); }
        else if (p === 'take') { seed.state = 'held'; lumi.seed = true; emit('take'); }
        else if (p === 'throw') {
            lumi.seed = false; seed.state = 'flying';
            seed.x = lumi.x; seed.z = lumi.z; seed.y = lumi.y + 1.5;
            seed.vx = Math.sin(lumi.yaw) * 10; seed.vz = Math.cos(lumi.yaw) * 10; seed.vy = 6.5;
            emit('throw');
            if (save.met && dragon.act !== 'eat') become('chase', 'excited');
        }
        else if (p === 'pet') { save.pets++; become('pet', 'love'); dragon.t = 0; grow('pet', 4); emit('pet'); }
        else if (p === 'hello') { become('sniff', 'curious'); grow('pet', 2); emit('hello'); }
        return p;
    }
    // --- the Sanctuary -------------------------------------------------------------------------------------
    function plotNear() { return PLOTS.findIndex(q => dist(q, lumi) < 2.2); }
    function passArch(from) {
        const to = ARCHES[from].arrive;
        Object.assign(lumi, { x: to.x, z: to.z, y: heightAt(to.x, to.z), yaw: Math.PI, vx: 0, vz: 0 });
        // everyone comes along
        Object.assign(dragon, { x: to.x + 3.2, z: to.z - 1, y: heightAt(to.x + 3.2, to.z - 1), yaw: Math.PI, speed: 0 }); become('idle', 'happy'); dragon.following = false;
        if (save.egg === 'hatched') { Object.assign(baby, { x: to.x - 2.4, z: to.z - 1 }); collide(baby, 0.5); babyBecome('idle', 'happy'); }
        if (from === 'glade') { save.homed = true; for (const f of friends) if (save[f.woke] && !save[f.home]) { save[f.home] = true; emit('say', { text: f.arrived }); } }
        emit('arch', { to: from === 'glade' ? 'sanctuary' : 'glade' });
    }

    // --- Frostfang -----------------------------------------------------------------------------------------
    // New friends stay where they woke until you next go home, and live in the Sanctuary from then on
    const friends = [
        { id: 'rime', woke: 'rime', home: 'rimeHome', wild: RIME, den: DEN_ICE, arrived: 'Rime has followed you home, and settled by the cold pool.' },
        { id: 'fern', woke: 'fern', home: 'fernHome', wild: FERN, den: DEN_LEAF, arrived: 'Fern has come home too, and curled up in a bed of moss.' },
        { id: 'volt', woke: 'volt', home: 'voltHome', wild: VOLT, den: DEN_STORM, arrived: 'Volt has raced you home, and claimed a warm slab of rock.' },
    ];
    const friendNear = () => friends.find(f => { const at = save[f.home] ? f.den : f.wild; return save[f.woke] && dist(at, lumi) < at.r + 2.2; });
    function neveWords() {
        if (save.rime) return '"Rime is awake! Go and say hello. It will not forget you."';
        if (!save.elder) return '"A Frostscale sleeps in the ice. Only a true flame melts the seals, and I hear a very old dragon in Emberfall keeps one."';
        return '"Three seals of ice hold Rime asleep. Your Emberwing carries the old flame. Stand near each and press G."';
    }

    // --- Emberfall -----------------------------------------------------------------------------------------
    function brazierNear() { return BRAZIERS.findIndex((b, i) => !b.high && !(save.kindled & (1 << i)) && dist(b, lumi) < 3.4); }
    function lightBrazier(i) {
        save.kindled |= 1 << i; emit('flame'); emit('kindle', { i });
        const left = 3 - [0, 1, 2].filter(k => save.kindled & (1 << k)).length;
        if (left) emit('say', { text: `The brazier wakes. ${left} still sleeping.` });
        else if (!save.elder) { save.elder = true; emit('wake'); grow('fly', 12); }
    }
    // what Ashka, the keeper, has to say
    function words() {
        if (save.elder) return `"You woke the Elder! ${species.name} carries its ember now. Press G and see."`;
        if (save.kindled) return save.kindled & 4 ? '"The high one burns. Now the two on the ground."' : '"Good. One of them sits high on the stone. Only wings will reach it."';
        return '"Three braziers have gone cold, and the Elder sleeps without them. Would a dragon friend relight them?"';
    }
    // --- riding --------------------------------------------------------------------------------------------
    // What the R key does, or ''
    function ridePrompt() {
        if (riding) return flight.mode === 'ground' ? 'off' : flight.mode === 'fly' ? 'land' : '';
        return save.met && regionOf(dragon.x) !== 'sanctuary' && stageOf(save.trust) >= RIDE_STAGE && !lumi.egg && !lumi.seed && dist(dragon, lumi) < PET_REACH + 0.5 ? 'on' : '';
    }
    function ride() {
        const p = ridePrompt();
        if (p === 'on') {
            if (!sky) { emit('say', { text: `${species.name} is not quite ready to fly. Give it a moment.` }); return ''; }
            riding = true; dragon.following = false; Object.assign(flight, newFlight()); become('follow', 'happy'); dragon.speed = 0;
            emit('mount'); emit('say', { text: 'Up you get! Press Space to take off.' });
        } else if (p === 'off') {
            riding = false; lumi.x = dragon.x + Math.cos(dragon.yaw) * 2.4; lumi.z = dragon.z - Math.sin(dragon.yaw) * 2.4; lumi.vx = lumi.vz = lumi.vy = lumi.air = 0; collide(lumi, 0.8);
            become('greet', 'happy'); dragon.speed = 0; emit('dismount');
        } else if (p === 'land') { land(flight, dragon); emit('landing'); }
        return p;
    }
    function steerRide(dt, input) {
        dragon.t += dt; dragon.turn = 0; dragon.look = null; dragon.mood = 'happy';
        if (flight.mode === 'ground') {
            // on foot: walk where the stick points
            const len = Math.hypot(input.x, input.z), was = dragon.yaw;
            if (len > 0.1) { const off = angle(dragon.yaw, Math.atan2(input.x, input.z)), turn = Math.sign(off) * Math.min(Math.abs(off), dt * 3); dragon.yaw += turn; dragon.turn = turn / dt; }
            const pace = len > 0.1 ? (input.run ? temper.run : temper.walk * 1.5) * Math.max(0.2, 1 - Math.abs(angle(dragon.yaw, was)) * 5) : 0;
            dragon.speed += (pace - dragon.speed) * Math.min(1, dt * 5);
            dragon.x += Math.sin(dragon.yaw) * dragon.speed * dt; dragon.z += Math.cos(dragon.yaw) * dragon.speed * dt;
            collide(dragon, 1.1); dragon.y = heightAt(dragon.x, dragon.z);
            if (input.jump) { sky.place(dragon.x, dragon.y + 0.1, dragon.z); flight.speed = dragon.speed; takeOff(flight); save.flights++; emit('takeoff'); }
        } else {
            for (const e of fly(flight, dragon, input.fly || {}, sky, dt)) emit(e.type);
            dragon.speed = flight.mode === 'ground' ? 0 : flight.speed;
            const gate = gatesOf(regionOf(dragon.x)).find(g => Math.hypot(g.x - dragon.x, g.y - dragon.y - 1.7, g.z - dragon.z) < 5);
            if (flight.mode === 'fly' && gate) {
                Object.assign(dragon, gate.arrive); flight.vy = 0; sky.place(dragon.x, dragon.y, dragon.z); if (gate.to === 'emberfall') save.visited = true; if (gate.to === 'frostfang') save.frosted = true; if (gate.to === 'wildlands') save.wilded = true; if (gate.to === 'stormreach') save.stormed = true; emit('travel', { to: gate.to });
            }
            BEACONS.forEach((b, i) => {
                if (flight.mode !== 'fly' || save.beacons & (1 << i) || Math.hypot(b.x - dragon.x, b.y - dragon.y - 1.7, b.z - dragon.z) > 5) return;
                save.beacons |= 1 << i; grow('fly', 4);
                const left = 3 - [0, 1, 2].filter(k => save.beacons & (1 << k)).length;
                emit('beacon', { i });
                if (left) emit('say', { text: `The beacon sings. ${left} still dark.` });
                else { save.volt = true; emit('charged'); }
            });
            const high = BRAZIERS[2];
            if (flight.mode === 'fly' && !(save.kindled & 4) && Math.hypot(high.x - dragon.x, high.y - dragon.y - 1.7, high.z - dragon.z) < 8) lightBrazier(2);
            for (const ember of embers) if (ember.lit && flight.mode !== 'ground' && Math.hypot(ember.x - dragon.x, ember.y - dragon.y - 1.7, ember.z - dragon.z) < 3.2) {
                ember.lit = false; save.embers++; grow('fly', 3); emit('ember', { x: ember.x, y: ember.y, z: ember.z, left: embers.filter(e => e.lit).length });
            }
            if (embers.every(e => !e.lit)) { embers.forEach(e => { e.lit = true; }); emit('allEmbers'); }
        }
        // Lumi goes where Kindle goes
        lumi.x = dragon.x; lumi.z = dragon.z; lumi.y = dragon.y + 2.2; lumi.yaw = dragon.yaw; lumi.speed = dragon.speed; lumi.vx = lumi.vz = lumi.vy = lumi.air = 0;
    }

    // "Come with me" and "wait here"
    function call() {
        if (riding) return false;
        if (!save.met) { emit('say', { text: 'Something rustles, but stays where it is.' }); return false; }
        if (stageOf(save.trust) < 1) { become('sniff', 'curious'); emit('say', { text: `${species.name} tilts its head. It doesn't know you well enough to follow yet.` }); return false; }
        dragon.following = !dragon.following;
        become(dragon.following ? 'greet' : 'sit', dragon.following ? 'happy' : 'calm');
        emit('say', { text: dragon.following ? `${species.name} is coming with you.` : `${species.name} will wait here.` });
        return true;
    }

    // --- the egg and the hatchling -------------------------------------------------------------------------
    // The egg shows itself in the ruin once Kindle knows you
    function eggWaiting() { return save.egg === 'hidden' && !lumi.egg && save.met && stageOf(save.trust) >= 1; }
    function warm(amount) {
        if (save.egg !== 'nest') return;
        const before = save.warmth;
        save.warmth = Math.min(100, save.warmth + amount);
        for (const mark of [35, 70]) if (before < mark && save.warmth >= mark) { emit('crack'); emit('say', { text: mark < 50 ? 'Tap, tap. A crack!' : 'The egg is wriggling. Nearly there.' }); }
        if (save.warmth < 100) return;
        save.egg = 'hatched';
        Object.assign(baby, { x: NEST.x, z: NEST.z + 1.5, yaw: 0 }); collide(baby, 0.4); babyBecome('stretch', 'sleepy');
        emit('hatch'); grow('hatch', 12);
        if (dist(dragon, NEST) < 9) become('greet', 'happy');
    }
    function babyBecome(act, mood) { baby.act = act; baby.t = 0; if (mood) baby.mood = mood; emit('babyAct', { act }); }
    function care(amount) { save.care = Math.min(100, save.care + amount / (1 + tired.baby * 0.8)); tired.baby++; }
    function thinkBaby(dt) {
        const d = dist(baby, lumi), act = baby.act;
        baby.t += dt; baby.turn = 0; baby.look = d < 12 ? lumi : null;
        let moved = false;
        if (act === 'pet' || act === 'eat' || act === 'stretch') { face(lumi, dt, baby); if (baby.t > 2.6) babyBecome('idle', 'happy'); }
        else if (d < 60 && (d > 3.4 || (act === 'follow' && d > 2.4))) { if (act !== 'follow') babyBecome('follow', 'excited'); moved = true; walk(lumi, d > 8 ? temper.run : Math.max(3.2, lumi.speed), 2.1, dt, baby); }
        else {
            if (act === 'follow') babyBecome('idle', 'happy');
            babyNext -= dt;
            if (act !== 'idle' && baby.t > (act === 'sleep' ? 20 : 3)) babyBecome('idle', 'happy');
            else if (babyNext <= 0) { babyNext = 3 + random() * 3; const c = ['sit', 'sniff', 'look', 'swish', 'scratch', 'sleep']; babyBecome(c[Math.floor(random() * c.length) % c.length], 'curious'); }
        }
        if (!moved) baby.speed = Math.max(0, baby.speed - dt * 10);
        collide(baby, 0.5);
        baby.y = heightAt(baby.x, baby.z);
    }

    // --- Kindle --------------------------------------------------------------------------------------------
    function walk(to, pace, stop, dt, dragon = kindle) {
        const d = dist(dragon, to);
        if (d <= stop) return true;
        const way = steer(dragon, to, 1.1), want = Math.atan2(way.x, way.z), off = angle(dragon.yaw, want);
        const turn = Math.sign(off) * Math.min(Math.abs(off), dt * 4.5);
        dragon.yaw += turn; dragon.turn = turn / dt;
        const slow = Math.max(0.25, 1 - Math.abs(off) / 2) * Math.min(1, (d - stop) / 1.5 + 0.3);
        dragon.speed += (pace * slow - dragon.speed) * Math.min(1, dt * 5);
        dragon.x += Math.sin(dragon.yaw) * dragon.speed * dt; dragon.z += Math.cos(dragon.yaw) * dragon.speed * dt;
        return false;
    }
    function face(to, dt, dragon = kindle) { const off = angle(dragon.yaw, toward(dragon, to)); if (Math.abs(off) > 0.35) { const turn = Math.sign(off) * Math.min(Math.abs(off), dt * 3); dragon.yaw += turn; dragon.turn = turn / dt; } }

    function think(dt) {
        const d = dist(dragon, lumi), act = dragon.act, name = species.name;
        dragon.t += dt; dragon.turn = 0; dragon.look = d < 14 ? lumi : null;
        let moved = false;
        const go = (to, pace, stop) => { moved = true; return walk(to, pace, stop, dt); };

        if (!save.met) {
            // Shy at first: a rush sends it backing away, standing or strolling nearby draws it out
            if (act === 'hide') { if (d < 11) { become('peek', 'curious'); emit('say', { text: 'Something is watching from behind the old tree…' }); } return; }
            if (lumi.speed > WALK + 1 && d < 9 && act !== 'startle') { calm = 0; become('startle', 'startled'); emit('say', { text: 'You startled it. Try walking.' }); }
            if (dragon.act === 'startle') { if (dragon.t < 1.2) { face(lumi, dt); const k = 2.4 * dt * temper.shy; dragon.x -= Math.sin(dragon.yaw) * k; dragon.z -= Math.cos(dragon.yaw) * k; } else if (dragon.t > 2) become('peek', 'curious'); return; }
            calm = d < 10 && lumi.speed <= WALK + 0.5 ? calm + dt : 0;
            if (calm > 2.5 && d > 3) become('approach', 'curious');
            if (dragon.act === 'approach') { if (d > 13) become('peek'); else if (go(lumi, 1.3, 2.9)) meet(); }
            else face(lumi, dt);
            if (d < 3.1 && lumi.speed < 0.5 && calm > 1.5) meet();
            return;
        }

        stillFor = lumi.speed < 0.2 ? stillFor + dt : 0;
        if (act === 'welcome') { if (go(lumi, temper.run * 0.7, 3.2)) become('greet', 'happy'); return; }
        // watching over the egg, and breathing a little warmth on it
        if (act === 'brood') { if (save.egg !== 'nest') become('idle'); else if (go(NEST, temper.walk, 2.7)) become('guard', 'calm'); return; }
        if (act === 'guard') {
            face(NEST, dt); dragon.look = NEST_LOOK;
            if (Math.floor(dragon.t / 4) !== Math.floor((dragon.t - dt) / 4) && save.egg === 'nest') { emit('flame'); warm(stageOf(save.trust) >= 3 ? 7 : 4); }
            if (dragon.t > 16 || save.egg !== 'nest') become('idle', 'happy');
            return;
        }
        // a best companion settles down beside you when you rest
        if (act === 'cuddle' || act === 'curl') {
            if (lumi.speed > 0.5) { become('idle', 'happy'); return; }
            if (act === 'cuddle' && go(lumi, temper.walk, 2.7)) become('curl', 'love');
            return;
        }
        if (stageOf(save.trust) >= 4 && stillFor > 4 && d < 9 && ['idle', 'follow', 'sit'].includes(act)) { become('cuddle', 'love'); return; }
        if (act === 'breathe' || act === 'gust') { if (dragon.t > 1.2) become('idle', 'happy'); return; }
        if (act === 'greet') { face(lumi, dt); if (dragon.t > 2.2) become('idle', 'happy'); return; }
        if (act === 'pet') { face(lumi, dt); if (d > PET_REACH + 1.5 || dragon.t > 3.2) become(dragon.t > 3 ? 'celebrate' : 'idle', 'happy'); return; }
        if (act === 'eat') { face(lumi, dt); if (dragon.t > 3) become('celebrate', 'happy'); return; }
        if (act === 'celebrate') { if (dragon.t > 0.9 && dragon.t - dt <= 0.9 && stageOf(save.trust) >= 2) emit('flame'); if (dragon.t > 2.2) become('idle', 'happy'); return; }
        if (act === 'sniff') { face(lumi, dt); if (dragon.t > 2) become('idle', 'curious'); return; }
        if (act === 'chase') {
            dragon.look = seed;
            if (seed.state !== 'flying' && seed.state !== 'rest') { become('idle'); return; }
            if (go(seed, temper.run, 1.5) && seed.state === 'rest') { seed.state = 'mouth'; become('fetch', 'happy'); emit('catch'); }
            return;
        }
        if (act === 'fetch') {
            // Once it trusts you it brings the seed all the way back; before that it drops it part of the way
            const home = stageOf(save.trust) >= 2 ? 2.6 : 5.5;
            if (go(lumi, temper.run * 0.6, home)) { seed.state = 'rest'; seed.x = dragon.x + Math.sin(dragon.yaw) * 1.7; seed.z = dragon.z + Math.cos(dragon.yaw) * 1.7; seed.y = heightAt(seed.x, seed.z) + 0.35; save.fetches++; grow('fetch', 6); become('celebrate', 'excited'); emit('returned'); }
            return;
        }

        // strolling between its favourite places in the sanctuary
        if (act === 'stroll') { if (walk(haunt, temper.walk, 1.4, dt)) become(random() < 0.5 ? 'sit' : 'sniff', 'calm'); else if (dragon.t > 14) become('idle'); return; }
        if (dragon.following) {
            if (d > 4.6 || (act === 'follow' && d > 3.4)) { become('follow', 'happy'); go(lumi, d > 9 ? temper.run : Math.max(temper.walk, lumi.speed * 1.05), 3.2); return; }
            if (act === 'follow') become('idle', 'calm');
        }

        // Its own little life
        idleFor = d < 12 && lumi.speed > 0.5 ? 0 : idleFor + dt;
        if (act === 'butterfly') { dragon.look = butterfly; if (go(butterfly, temper.walk * 1.6, 1.2) || dragon.t > 7) become(dragon.t > 7 ? 'idle' : 'pounce', 'excited'); return; }
        if (act === 'pounce') { if (dragon.t > 1) { butterfly.x = -butterfly.x || 6; become('idle', 'happy'); } return; }
        if (act === 'sleep') { dragon.look = null; if ((d < 3 && lumi.speed > 0.5) || dragon.t > 40) { idleFor = 0; become('stretch', 'sleepy'); } return; }
        if (act !== 'idle' && act !== 'follow') { if (dragon.t > (act === 'sit' ? 8 : 3.4)) become('idle', 'calm'); return; }
        next -= dt;
        if (next > 0) return;
        next = 3 + random() * 4;
        if (!dragon.following && regionOf(dragon.x) === 'sanctuary' && random() < 0.45) { haunt = HAUNTS[Math.floor(random() * HAUNTS.length) % HAUNTS.length]; become('stroll', 'happy'); return; }
        // the egg comes before butterflies
        if (save.egg === 'nest' && !dragon.following && regionOf(dragon.x) === 'glade' && time - brooded > 25) { brooded = time; become('brood', 'curious'); emit('say', { text: `${name} goes to keep the egg warm.` }); return; }
        if (idleFor > 35 && !dragon.following) { become('sleep', 'sleepy'); return; }
        const choices = ['look', 'scratch', 'stretch', 'sniff', 'sit', 'swish'];
        if (!dragon.following && regionOf(dragon.x) === 'glade') choices.push('butterfly', 'butterfly');
        const pick = choices[Math.floor(random() * choices.length) % choices.length];
        become(pick, pick === 'butterfly' ? 'excited' : pick === 'sit' ? 'calm' : 'curious');
        if (pick === 'butterfly') emit('say', { text: `${name} has spotted a butterfly.` });
    }

    function moveSeed(dt) {
        if (seed.state === 'held') { seed.x = lumi.x + Math.sin(lumi.yaw) * 0.9; seed.z = lumi.z + Math.cos(lumi.yaw) * 0.9; seed.y = lumi.y + 0.85; return; }
        if (seed.state !== 'flying') return;
        seed.vy -= 16 * dt;
        seed.x += seed.vx * dt; seed.y += seed.vy * dt; seed.z += seed.vz * dt;
        const bounced = collide(seed, 0.3), ground = heightAt(bounced.x, bounced.z) + 0.35;
        if (seed.y <= ground) { seed.y = ground; if (seed.vy < -3) { seed.vy *= -0.4; seed.vx *= 0.55; seed.vz *= 0.55; emit('bounce'); } else { seed.state = 'rest'; seed.vx = seed.vy = seed.vz = 0; } }
    }

    // input: { x, z } a direction in the world (length up to 1), { run, jump }
    function step(dt, input) {
        time += dt;
        powers.step(dt);
        if (riding) {
            if (warming) warming = Math.max(0, warming - dt);
            if (!input.title) warm(dt * 0.4);
            for (const b of bushes) if (!b.ripe && (b.wait -= dt) <= 0) b.ripe = true;
            for (const key in tired) tired[key] = Math.max(0, tired[key] - dt / 45);
            steerRide(dt, input);
            if (save.egg === 'hatched') thinkBaby(dt);
            moveSeed(dt);
            return;
        }
        const len = Math.hypot(input.x, input.z), pace = input.run ? RUN : WALK, k = 1 - Math.exp(-dt * 12);
        lumi.vx += ((len ? input.x / Math.max(1, len) : 0) * pace - lumi.vx) * k;
        lumi.vz += ((len ? input.z / Math.max(1, len) : 0) * pace - lumi.vz) * k;
        const before = { x: lumi.x, z: lumi.z };
        lumi.x += lumi.vx * dt; lumi.z += lumi.vz * dt;
        collide(lumi, 0.8);
        // Kindle is solid too
        const gap = dist(lumi, dragon);
        if (gap < 2) { const push = (2 - gap) / (gap || 1); lumi.x += (lumi.x - dragon.x) * push; lumi.z += (lumi.z - dragon.z) * push; collide(lumi, 0.8); }
        lumi.speed = Math.min(RUN, Math.hypot(lumi.x - before.x, lumi.z - before.z) / (dt || 1));
        if (len > 0.1) lumi.yaw = Math.atan2(input.x, input.z);
        if (input.jump && !lumi.air) { lumi.vy = 7; lumi.air = 0.001; emit('jump'); }
        if (lumi.air) { lumi.vy -= 20 * dt; lumi.air = Math.max(0, lumi.air + lumi.vy * dt); if (!lumi.air) lumi.vy = 0; }
        lumi.y = heightAt(lumi.x, lumi.z) + lumi.air;

        for (const b of bushes) if (!b.ripe && (b.wait -= dt) <= 0) b.ripe = true;
        for (const key in tired) tired[key] = Math.max(0, tired[key] - dt / 45);
        butterfly.x += Math.cos(time * 0.9) * dt * 1.6; butterfly.z += Math.sin(time * 1.3) * dt * 1.6;
        collide(butterfly, 0.5); butterfly.y = heightAt(butterfly.x, butterfly.z) + 1.6 + Math.sin(time * 5) * 0.3;

        if (warming) warming = Math.max(0, warming - dt);
        if (!input.title) warm(dt * 0.4);  // the sunny nest does a little on its own
        if (save.egg === 'hatched') thinkBaby(dt);

        const was = dragon.speed;
        think(dt);
        if (!WALKING.includes(dragon.act)) dragon.speed = Math.max(0, was - dt * 10);
        collide(dragon, 1.1);
        dragon.y = heightAt(dragon.x, dragon.z);
        moveSeed(dt);
    }

    return { species, lumi, dragon, baby, eggWaiting, flight, embers, ride, ridePrompt, get riding() { return riding; }, get region() { return regionOf(lumi.x); }, powers, breathe: () => powers.use('flame'), gust: () => powers.use('gust'), canBreathe: powers.canBreathe, canGust: powers.canGust, setSky(s) { sky = s; }, seed, bushes, butterfly, step, use, call, prompt, take: () => events.splice(0) };
}
