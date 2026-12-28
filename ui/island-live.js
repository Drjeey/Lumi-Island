/* Live views: what's going on, drawn as a small picture of the thing itself instead of a line of words.
   The song's place, the shape of your day and week, countdowns, power, laps, and a second activity beside the island.
   Everything here comes from real data (media.py, focus.py, reminders.py, system.py). Rules: design/island-live-views.md.
   Loaded after island.js and island-tools.js. */
const fmtSpan = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60;
    return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s % 60).padStart(2, '0'); };
const clockAt = ms => new Date(ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
const bigSpan = min => (min >= 60 ? `${Math.floor(min / 60)}<small>h</small> ` : '') + (min % 60 || min < 60 ? `${min % 60}<small>min</small>` : '');
const setPart = (el, share) => el.style.setProperty('--p', (100 * Math.max(0, Math.min(1, share))).toFixed(1) + '%');
document.addEventListener('input', e => { if (e.target.type === 'range') fillRange(e.target); });
function fillRange(el) {  // the fill ends under the middle of the thumb
    const f = (el.value - el.min) / (el.max - el.min || 1);
    el.style.setProperty('--f', f);
    el.classList.toggle('zero', f === 0);
    el.parentElement.classList.toggle('covered', f > 0);  // the icon inside is dark on the bright fill
}

// --- how wide the compact island is for each thing it shows; the second activity sits just past its edge ---
const COMPACT_WIDTH = { '': 120, toast: 240, volume: 210, focus: 164, stopwatch: 164, media: 224, agent: 290, due: 232, next: 232, battery: 184, notice: 330 };
function syncCompactWidth(act) {
    let width = act === 'status' ? parseFloat(dom.island.style.getPropertyValue('--status-w')) || 168 : COMPACT_WIDTH[act] ?? 120;
    if (act === 'focus') width += (focusPaused || focusKind === 'break' ? 50 : 0) + (dom.focusAgent.hidden ? 0 : 32);
    const now = dom.island.offsetWidth;  // read before anything changes: reading between two changes would start one early
    const wide = window.sizePill ? sizePill(act, width) : width;
    document.body.style.setProperty('--w', wide + 'px');
    if (wide + 1 < now && window.holdShrink) queueMicrotask(holdShrink);
}

// --- a second activity, split off to the right of the island ---
const CAN_SHARE = ['focus', 'stopwatch', 'next', 'media', 'agent', 'due'];  // the short confirmations keep the stage to themselves
let miniShows = '';
function renderMini(act) {
    const soon = nextReminder();
    const other = !CAN_SHARE.includes(act) ? '' : [['focus', focusRunning], ['stopwatch', stopwatchRunning()], ['next', !!soon], ['media', media.active && media.playing]]
        .find(([name, on]) => on && name !== act)?.[0] || '';
    const mini = $('island-mini');
    if (other !== miniShows) {
        miniShows = other;
        if (other) {
            mini.className = 'mini-' + other + ' shown';
            mini.innerHTML = other === 'media' ? '<span class="art"></span>' : `<span class="gauge">${iconSvg({ focus: 'hourglass', stopwatch: 'stopwatch', next: 'bell' }[other])}</span>`;
        } else mini.classList.remove('shown');
        mini.tabIndex = other ? 0 : -1;
        mini.setAttribute('aria-hidden', !other);
        trackHitAreas(600);
    }
    if (!other) return;
    const face = mini.firstElementChild;
    if (other === 'focus') { setPart(face, focusShare); mini.classList.toggle('break', focusKind === 'break'); }
    if (other === 'next') setPart(face, minutesTo(soon) / 60);
    if (other === 'stopwatch') setPart(face, 1);
    if (other === 'media') face.style.backgroundImage = media.art ? `url("${media.art}")` : '';
    mini.setAttribute('aria-label', other === 'focus' ? `${focusKind === 'break' ? 'Break' : 'Focus'} timer running. Open it` : other === 'stopwatch' ? 'Stopwatch running. Open it'
        : other === 'next' ? `${soon.text} ${inWords(soon)}. Open reminders` : `Now playing: ${media.title}. Open the player`);
}
$('island-mini').addEventListener('click', () => ({ focus: () => call('open_focus'), stopwatch: () => openTool('stopwatch'),
    next: () => openTool('remind'), media: () => call('open_music') })[miniShows]?.());

// --- the next reminder, counting down for its last hour ---
let upcoming = [], upcomingTimer = null;
const minutesTo = r => (r.due * 1000 - Date.now()) / 60000;
const nextReminder = () => upcoming.find(r => minutesTo(r) > 0 && minutesTo(r) <= 60);
const shortTo = r => minutesTo(r) < 1 ? 'now' : Math.ceil(minutesTo(r)) + 'm';
const inWords = r => minutesTo(r) < 1 ? 'in under a minute' : `in ${Math.ceil(minutesTo(r))} min`;
function setUpcoming(items) {
    upcoming = items || [];
    tickUpcoming();
    if (state === 'dashboard') renderDay();
}
function tickUpcoming() {
    clearTimeout(upcomingTimer);
    if (state === 'idle') renderCompact();
    if (state === 'dashboard') renderDashNow();
    const next = upcoming.find(r => minutesTo(r) > 0);
    if (!next) return;
    // Every 15 seconds in the last hour, otherwise only when that hour begins
    const wait = minutesTo(next) <= 60 ? 15000 : (minutesTo(next) - 60) * 60000 + 500;
    upcomingTimer = setTimeout(tickUpcoming, Math.min(wait, 3600000));
}
function renderNext() {
    const r = nextReminder();
    $('next-title').textContent = r.text;
    $('next-left').textContent = shortTo(r);
    setPart($('next-gauge'), minutesTo(r) / 60);
    $('next-ui').classList.toggle('soon', minutesTo(r) <= 5);
}

// --- power: a few seconds when it's plugged in, unplugged or running low ---
let power = null;
function showBattery(d) {
    power = d;
    $('bt-text').textContent = d.event === 'plugged' ? 'Charging' : d.event === 'low' ? 'Running low' : d.left ? spanWords(d.left) + ' left' : 'On battery';
    $('bt-level').textContent = d.level + '%';
    setPart($('bt-cell'), d.level / 100);
    $('battery-ui').className = 'content compact ' + d.event;
    if (d.event === 'plugged') reactToContext('nod');
    if (d.event === 'low') reactToContext('notice');
    showToast('', 'battery', d.event === 'low' ? 6000 : 3200);
}
const spanWords = min => (min >= 60 ? Math.floor(min / 60) + ' h ' : '') + (min % 60 ? min % 60 + ' min' : '');

// --- the song: where it is, and a colour taken from its cover ---
let songTimer = null, seeking = false, tintFor = null;
const songAt = () => Math.min(media.length, media.playing && media.started ? Date.now() / 1000 - media.started : media.at || 0);
function renderSong() {
    clearTimeout(songTimer);
    const known = !!(media.active && media.length), changed = $('seek').hidden === known;
    $('seek').hidden = !known;
    if (changed && state === 'music') { placeLumi(); trackHitAreas(500); }
    if (!known) return;
    const bar = $('seek-bar');
    bar.max = media.length;
    bar.disabled = !media.can_seek;
    if (!seeking) bar.value = songAt();
    fillRange(bar);
    $('seek-now').textContent = fmtSpan(+bar.value);
    $('seek-left').textContent = '-' + fmtSpan(media.length - bar.value);
    bar.setAttribute('aria-valuetext', `${fmtSpan(+bar.value)} of ${fmtSpan(media.length)}`);
    if (media.playing && state === 'music' && !windowHidden) songTimer = setTimeout(renderSong, 1000);  // only while you can see it
}
$('seek-bar').addEventListener('input', () => { seeking = true; renderSong(); });
$('seek-bar').addEventListener('change', async () => {
    const to = +$('seek-bar').value;
    // Shown there at once; the player's own report follows within a second or so
    if (media.playing) media.started = Date.now() / 1000 - to; else media.at = to;
    seeking = false;
    if (await call('seek_media', to) === false) showToast("That app won't let me skip");
});
function tintFromArt() {
    const art = media.art || '';
    if (art === tintFor) return;
    tintFor = art;
    const root = document.documentElement.style;
    $('music-bg').style.backgroundImage = '';
    if (!art) { root.removeProperty('--song'); return; }
    const img = new Image();
    img.onload = () => {
        if (tintFor !== art) return;
        const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true });
        c.width = c.height = 16;
        g.drawImage(img, 0, 0, 16, 16);
        root.setProperty('--song', coverColour(g.getImageData(0, 0, 16, 16).data));
        // The card's glow is blurred once per cover, small, and stretched: a live blur is redrawn with every frame
        c.width = 96; c.height = 48;
        g.filter = 'blur(9px) saturate(1.7) brightness(0.52)';
        g.drawImage(img, -24, -48, 144, 144);
        $('music-bg').style.backgroundImage = `url("${c.toDataURL('image/jpeg', 0.9)}")`;
    };
    img.src = art;
}
// The cover's strongest colour, always light enough to read on black. A grey cover stays grey.
function coverColour(px) {
    const bins = Array.from({ length: 12 }, () => [0, 0, 0]);  // weight, and the hue as a direction
    for (let i = 0; i < px.length; i += 4) {
        const r = px[i] / 255, g = px[i + 1] / 255, b = px[i + 2] / 255, max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
        if (d < 0.12) continue;
        const h = 60 * (max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4), a = h * Math.PI / 180, bin = bins[Math.floor(h / 30) % 12];
        bin[0] += d; bin[1] += d * Math.cos(a); bin[2] += d * Math.sin(a);
    }
    const best = bins.reduce((a, b) => b[0] > a[0] ? b : a);
    if (best[0] < 4) return 'hsl(240 6% 78%)';
    return `hsl(${Math.round((Math.atan2(best[2], best[1]) * 180 / Math.PI + 360) % 360)} 80% 74%)`;
}

// --- the top of the dashboard: the time, and the next thing coming (a reminder today first, then whichever is sooner) ---
function comingUp(now, reminders, deadline, days) {
    const r = reminders.find(x => x.due * 1000 > now), midnight = n => new Date(now.getFullYear(), now.getMonth(), now.getDate() + n).getTime();
    if (r && (!deadline || r.due * 1000 < midnight(Math.max(days, 1)))) {
        const min = Math.ceil((r.due * 1000 - now) / 60000), when = new Date(r.due * 1000);
        const day = r.due * 1000 < midnight(1) ? '' : r.due * 1000 < midnight(2) ? 'tomorrow' : when.toLocaleDateString([], { weekday: 'long' });
        return { kind: 'remind', text: r.text, lead: day || (min < 60 ? `in ${min} min` : `in ${Math.floor(min / 60)} h` + (min % 60 ? ` ${min % 60} min` : '')), time: clockAt(when) };
    }
    if (deadline) return { kind: 'due', text: deadline.title, lead: days > 1 ? `in ${days} days` : days === 1 ? 'tomorrow' : days === 0 ? 'today' : 'overdue', time: 'deadline' };
    return null;
}
let dayTimer = null;
function renderDay() {
    clearTimeout(dayTimer);
    if (state !== 'dashboard') return;
    const now = new Date(), deadline = nextDeadline(), next = comingUp(now, upcoming, deadline, deadline ? daysLeft(deadline.date) : 0), button = $('day-next');
    const parts = new Intl.DateTimeFormat([], { hour: 'numeric', minute: '2-digit' }).formatToParts(now), half = parts.find(p => p.type === 'dayPeriod');
    $('day-clock').textContent = parts.filter(p => p !== half).map(p => p.value).join('').trim();
    $('day-half').textContent = half ? half.value : '';
    $('day-date').textContent = now.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' });
    button.hidden = !next;
    if (next) {
        button.dataset.tool = next.kind;
        $('day-what').textContent = next.text;
        $('day-lead').textContent = next.lead;
        $('day-when').textContent = next.time;
        button.setAttribute('aria-label', `${next.text}, ${next.lead}, ${next.time}. Open ${next.kind === 'due' ? 'deadlines' : 'reminders'}`);
    }
    dayTimer = setTimeout(renderDay, 60050 - now % 60000);  // as the minute turns, while the dashboard is open
}
$('day-next').addEventListener('click', e => { e.stopPropagation(); if (e.currentTarget.dataset.tool === 'due') quickDeadlines(deadlineList); else openTool('remind'); });

// --- the focus panel: the last seven days, and the minutes of this session ---
let focusShare = 0;  // how much of the session is still ahead, 1 to 0
function renderWeek() {
    const week = focusInfo.week || [], top = Math.max(...week.map(d => d.minutes), 60);
    $('fp-week').replaceChildren(...week.map((d, i) => {
        const day = document.createElement('span'), track = document.createElement('b'), name = document.createElement('small'), date = new Date(d.date + 'T12:00');
        // The colour belongs to the height, so a longer day climbs into hotter colours
        track.style.setProperty('--h', d.minutes ? Math.max(12, 100 * d.minutes / top) + '%' : '0%');
        name.textContent = date.toLocaleDateString([], { weekday: 'narrow' });
        if (i === week.length - 1) day.className = 'today';
        day.title = `${date.toLocaleDateString([], { weekday: 'long' })}: ${d.minutes} min`;
        day.append(track, name);
        return day;
    }));
    $('fp-week').setAttribute('aria-label', 'Minutes focused in the last seven days: ' + week.map(d => d.minutes).join(', '));
}
// The running session as a lit ruler that burns down: only the tick that changes is touched
const TICKS = 48;
let scaleFor = 0;
function drawScale(total, remaining) {
    const ticks = $('fp-ticks');
    if (!ticks.children.length) ticks.innerHTML = '<i></i>'.repeat(TICKS);
    if (scaleFor !== total) {
        scaleFor = total;
        const min = total / 60, step = [1, 5, 10, 15, 30].find(s => min / s <= 5) || 60;
        const marks = []; for (let m = step; m < min; m += step) marks.push(m);
        $('fp-scale').innerHTML = marks.map(m => `<span style="left:${100 * m / min}%">${m}</span>`).join('');
    }
    const lit = Math.ceil(TICKS * remaining / total);
    if (+ticks.dataset.lit === lit) return;
    ticks.dataset.lit = lit;
    [...ticks.children].forEach((t, i) => { const c = i < lit - 1 ? 'on' : i === lit - 1 ? 'on head' : ''; if (t.className !== c) t.className = c; });
    [...$('fp-scale').children].forEach(n => n.classList.toggle('on', parseFloat(n.style.left) < 100 * remaining / total));
}
function focusEnds(remaining) { return `Ends ${clockAt(Date.now() + remaining * 1000)}`; }

// --- stopwatch laps as a timing sheet: the current one, then the last three; the quickest stands out ---
let lapsFor = -1;
function renderLaps(ms) {
    const laps = stopwatch.laps, best = laps.length > 1 ? Math.min(...laps) : -1;
    if (lapsFor !== laps.length) {
        lapsFor = laps.length;
        const rows = laps.map((lap, i) => ({ n: i + 1, lap })).slice(-3).reverse();
        $('sw-list').innerHTML = `<li class="current"><span>Lap ${laps.length + 1}</span><b></b></li>` + rows.map(r => `<li class="${r.lap === best ? 'best' : ''}"><span>Lap ${r.n}</span><b>${clockText(r.lap, true)}</b></li>`).join('');
        $('sw-laps').textContent = best > 0 ? `Best ${clockText(best, true)}` : laps.length ? 'First lap done' : 'Press Lap to time a part';
    }
    $('sw-list').querySelector('.current b').textContent = clockText(ms - laps.reduce((sum, lap) => sum + lap, 0), true);
}
document.querySelectorAll('input[type="range"]').forEach(fillRange);
