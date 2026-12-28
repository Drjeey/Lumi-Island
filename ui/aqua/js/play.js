// Joins the extra joys to the game: which friend comes along, races, the sanctuary, Ocean Sense (X), the water pulse (G),
// the tide door (T), the sundial and the camera (O). main.js calls step() every tick, use() on E and frame() for drawing.
import { FRIENDS, comes, looks, RACES, raceNear, createRace, SENSE, sensed, PULSE, SHOW, showNear, showable, nextShow, showName, PHOTOS, PHOTO_LONG, clockOf } from './extras.js';
import { hidden } from './regions.js';
import { floorAt, inKingdom, inCity, inTropics } from './world.js';

export const DIAL = { x: -7.6, z: -17.4, y: floorAt(-7.6, -17.4) };
export const POSES = ['As it comes', 'Hello!', 'Hooray', 'So cosy', 'Look at me', 'Heart'];
const CENTRE = 0.75;

// c: { lumi(), facts(), settings, save(), sound(id, x), fx(kind, x, y, z, more), note(text, s), announce(name, text), joy(n), aboard(), cam(), gain(words), spinAll(x, y, z), spin(), turnDay(hours), hour(), zone(), free() → may something new begin }
export function createPlay(c) {
    const race = createRace(), sense = { t: 0, age: 9, wait: 0, x: 0, y: 0, z: 0, list: [] }, pulse = { t: 0, gone: 0, wait: 0, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, dx: 0, dy: 0, dz: 0 }, photo = { on: false, pose: 0, snap: false, dist: 5, lift: 0 };
    let near = null, look = 0, chirp = 4, raceId = -1; const s = c.settings, me = () => c.lumi();
    const place = () => { const l = me(), z = c.zone(); return z ? z.name : inKingdom(l.x, l.z) < 1 ? 'Coral Kingdom' : inCity(l.x, l.z) < 1 ? 'Sunken Atlantis' : inTropics(l.x, l.z) < 1 ? 'Tropical Paradise' : l.mode === 'land' ? 'The first beach' : 'The lagoon'; };
    const friend = () => FRIENDS.find(f => f.id === s.friend && comes(f, c.facts()));
    const self = {
        race, sense, pulse, photo, place, get near() { return near; }, get friend() { return friend(); },
        // The first friend to come along joins at once, and says so
        news(was, now) { for (const f of FRIENDS) if (!was.has(f.need) && now.has(f.need)) { if (!s.friend) { s.friend = f.id; s.look_ = 0; } if (!s.learned.includes('friend')) s.learned.push('friend'); c.save(); c.note(`${f.name} would like to come with you! Choose who swims along in the journal.`, 6); } },
        // For those who earned a friend before there were any
        welcome() { const f = FRIENDS.find(q => comes(q, c.facts())); if (!f || s.friend || s.learned.includes('friend')) return; s.friend = f.id; s.learned.push('friend'); c.save(); setTimeout(() => c.note(`${f.name} swims along with you from now on. Choose your company in the journal.`, 6), 7000); },
        hint() {
            if (photo.on || c.aboard()) return ''; const l = me(); if (race.on) return ''; if (raceNear(l.x, l.y + CENTRE, l.z, c.facts()) >= 0) return 'race'; if (l.mode === 'under' && showNear(l.x, l.y + CENTRE, l.z) >= 0 && showable(c.facts()).length) return 'show'; if (l.mode === 'land' && Math.hypot(DIAL.x - l.x, DIAL.z - l.z) < 2.2) return 'dial'; return '';
        },
        use() {
            const l = me(), f = c.facts(); if (race.on) return false;
            const r = raceNear(l.x, l.y + CENTRE, l.z, f); if (r >= 0) { race.begin(r); raceId = r; c.sound('count', 0); c.announce('3', RACES[r].name); return true; }
            const i = l.mode === 'under' ? showNear(l.x, l.y + CENTRE, l.z) : -1; if (i >= 0 && showable(f).length) { s.stands[i] = nextShow(s.stands, i, f); c.save(); const p = SHOW[i]; c.sound(s.stands[i] ? 'collect' : 'take'); c.fx('chime', p.x, p.y + 1.2, p.z, 0xFFE27A); c.note(s.stands[i] ? showName(s.stands[i]) : 'An empty stand, for something still to be found', 2.5); return true; }
            if (l.mode === 'land' && Math.hypot(DIAL.x - l.x, DIAL.z - l.z) < 2.2) { c.turnDay(6); const h = (c.hour() + 6) % 24; c.sound('dial'); c.note(`The shadow runs round to ${h < 5 ? 'night' : h < 11 ? 'morning' : h < 17 ? 'afternoon' : h < 21 ? 'evening' : 'night'}`, 3); return true; }
            return false;
        },
        call() { // X
            const l = me(), f = c.facts(); if (!f.has('sense') || sense.wait > 0) return; Object.assign(sense, { t: SENSE.seconds, age: 0, wait: SENSE.seconds + SENSE.wait, x: l.x, y: l.y + CENTRE, z: l.z, list: sensed(f, s.found, l.x, l.y + CENTRE, l.z) }); c.sound('sense', sense.list.length); if (!sense.list.length) c.note('Nothing answers. All is found round here, or it is further off.', 3);
        },
        push(yaw, pitch) { // G
            const l = me(); if (!c.facts().has('pulse') || pulse.wait > 0 || c.aboard()) return; const p = Math.cos(pitch); Object.assign(pulse, { t: PULSE.reach / PULSE.speed, gone: 0, wait: PULSE.wait, dx: -Math.sin(yaw) * p, dy: Math.sin(pitch), dz: -Math.cos(yaw) * p, x: l.x, y: l.y + CENTRE, z: l.z, yaw: yaw + Math.PI, pitch }); c.spin(); c.sound('pulse'); },
        doorKey() { // T
            const l = me(); if (!c.facts().has('portal') || c.aboard()) return; const d = s.door;
            if (d.length && Math.hypot(d[0] - l.x, d[1] - l.y, d[2] - l.z) < 6) { s.door = []; c.save(); c.sound('door', 0); c.note('The tide door closes. Press T to open it somewhere else.', 3); return; }
            if (!d.length) { if (race.on) return; s.door = [l.x, l.y, l.z, l.yaw]; c.save(); c.sound('door', 1); c.fx('chime', l.x, l.y + 1.3, l.z, 0x9FF6FF); c.note('A tide door stands here now. Press T from anywhere to come back to it.', 4); return; }
            race.stop(); c.fx('burst', l.x, l.y + 1, l.z); c.travel(d[0], d[1], d[2], d[3]); c.sound('door', 2); c.fx('wake', d[0], d[1] + 1, d[2]);
        },
        camera(on = !photo.on) { photo.on = on; photo.pose = 0; photo.dist = 5; photo.lift = 0; photo.snap = false; c.shown(on); if (on) c.sound('page'); },
        step(dt) {
            const l = me(), f = c.facts(); sense.t = Math.max(0, sense.t - dt); sense.age += dt; sense.wait -= dt; pulse.wait -= dt;
            if (pulse.t > 0) { const k = PULSE.speed * dt; pulse.t -= dt; pulse.gone += k; pulse.x += pulse.dx * k; pulse.y += pulse.dy * k; pulse.z += pulse.dz * k; if (pulse.y < floorAt(pulse.x, pulse.z) + 0.3) pulse.t = Math.min(pulse.t, 0.08); c.spinAll(pulse.x, pulse.y - CENTRE, pulse.z); }
            if ((look -= dt) < 0) { look = 0.4; const list = friend() && !race.on ? sensed(f, s.found, l.x, l.y + CENTRE, l.z, 14, 1) : []; if (!near && list[0]) chirp = 0.2; near = list[0] || null; }
            if (near && (chirp -= dt) < 0) { chirp = 5 + Math.random() * 4; c.sound('friend', FRIENDS.findIndex(q => q.id === s.friend)); }
            if (race.on) raceId = RACES.indexOf(race.course); if (race.on && c.aboard()) race.stop();
            if (race.on) {
                const left = race.count, e = race.step(dt, l.x, l.y + CENTRE, l.z), k = RACES[raceId], won = race.zipDone === 0 || race.time <= race.zipDone;
                if (e === 'count') { c.sound('count', 0); c.announce(String(Math.ceil(race.count)), k.name); } else if (e === 'go') { c.sound('count', 1); c.announce('Go!', k.sky ? 'Hold Space under the leaf, and follow the rings' : 'Through the yellow rings, with Zip beside you'); }
                else if (e === 'ring') { const p = k.rings[race.next - 1]; c.sound('hoop', race.next); c.fx('collect', p.x, p.y, p.z); }
                else if (e === 'left') c.note('Zip swims home. Another time!', 3);
                else if (e === 'finish') { const best = s.best[raceId], first = !best || race.time < best; if (first) s.best[raceId] = Math.round(race.time * 10) / 10; c.save(); c.joy(3); c.sound('cheer'); c.fx('heart', l.x, l.y, l.z); c.announce(clockOf(race.time), first && best ? 'Your best so far! Zip claps both wings' : won ? 'Zip is out of breath, and very happy for you' : `Zip was a little quicker. Your best is ${clockOf(s.best[raceId])}`); c.gain(['race:' + k.id]); }
                return left;
            }
        },
        take(canvas) { // straight after drawing, while the picture is still there
            photo.snap = false; const p = document.createElement('canvas'), W = 320, H = 180, r = Math.max(W / canvas.width, H / canvas.height), w = W / r, h = H / r; p.width = W; p.height = H; p.getContext('2d').drawImage(canvas, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h, 0, 0, W, H);
            let q = 0.72, text = ''; do { text = `${place()}|${p.toDataURL('image/jpeg', q)}`; q -= 0.1; } while (text.length >= PHOTO_LONG && q > 0.1); if (text.length >= PHOTO_LONG) return;
            s.photos.push(text); if (s.photos.length > PHOTOS) s.photos.shift(); c.save(); c.sound('shutter'); c.gain(['photo']); return true;
        },
        // How Lumi holds itself for a picture. parts: the model's
        pose(parts, t) {
            const n = photo.pose; parts.hands.forEach(h => { const s_ = h.s, set = (x, y, z) => { h.x = x; h.y = y; h.z = z; h.g.position.set(x, y, z); };
                if (n === 1 && s_ > 0) set(1.02, 1.62 + Math.sin(t * 9) * 0.09, 0.25 + Math.cos(t * 9) * 0.04); else if (n === 2) set(s_ * 0.92, 1.5 + Math.abs(Math.sin(t * 6)) * 0.1, 0.1); else if (n === 3) set(s_ * 0.44, 0.72, 0.82); else if (n === 4) set(s_ * 1.22, 1.05, 0.1); else if (n === 5) set(s_ * 0.17, 0.98, 0.93); });
        },
        looks: () => looks(c.facts()), hidden: () => hidden(c.facts()).length,
    };
    return self;
}
