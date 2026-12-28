/* The toolbox: every tool in one panel, the ones you keep on the dashboard, and the small panels that belong to it
   (volume and PC figures, recent copies, stopwatch, reminders). Loaded after island.js. */
const openPage = name => () => { call('open_page', name); collapseSoon(); };
const TOOL_ROWS = [  // name of the row, then its tools: id, label, icon, what it does
    ['Time', [['focus', 'Focus', 'hourglass', () => call('open_focus')],
              ['stopwatch', 'Stopwatch', 'stopwatch', () => openTool('stopwatch')],
              ['remind', 'Remind me', 'clock', () => openTool('remind')],
              ['due', 'Deadlines', 'flag', () => quickDeadlines(deadlineList)],
              ['meeting', 'Meetings', 'calendar', () => quickMeeting()]]],
    ['Keep', [['note', 'Note', 'note', () => call('open_notes')],
              ['clips', 'Copies', 'copy', () => openTool('clips')],
              ['capture', 'Screenshot', 'capture', openPage('capture')],
              ['files', 'File help', 'folder', openPage('files')],
              ['text', 'Text help', 'text', openPage('text')]]],
    ['Ask', [['chat', 'Chat', 'chat', () => call('open_chat')],
             ['talk', 'Talk', 'mic', () => call('start_listening')],
             ['agents', 'Agents', 'agent', () => call('open_agents')],
             ['calc', 'Calculate', 'calc', openPage('calculate')],
             ['mail', 'Mail', 'mail', () => quickMail()]]],
    ['PC', [['controls', 'Controls', 'sliders', () => openTool('controls')],
            ['music', 'Music', 'music', () => call('open_music')],
            ['alerts', 'Alerts', 'bell', () => openTool('alerts')],
            ['quiet', 'Quiet', 'moon', () => toggleQuiet()],
            ['workspaces', 'Workspaces', 'grid', openPage('workspaces')]]]
];
const TOOLS = Object.fromEntries(TOOL_ROWS.flatMap(([, tools]) => tools).map(([id, label, icon, run]) => [id, { label, icon, run }]));
const MAX_PINNED_TOOLS = 4;
const pinnedTools = () => (prefs.dash_tools || []).filter(id => TOOLS[id]).slice(0, MAX_PINNED_TOOLS);
const iconSvg = name => `<svg class="icon" aria-hidden="true"><use href="#i-${name}"/></svg>`;

// --- the dashboard's round buttons ---
function renderDashTools() {
    $('dash-tools').innerHTML = pinnedTools().map(id =>
        `<button class="orb tool-${id}" type="button" data-tool="${id}"><i>${iconSvg(TOOLS[id].icon)}</i><span>${TOOLS[id].label}</span></button>`).join('');
    syncFocusButton();
}
$('dash-tools').addEventListener('click', e => { const b = e.target.closest('[data-tool]'); if (b) TOOLS[b.dataset.tool].run(); });
$('btn-more').addEventListener('click', () => openTool('tools'));

// --- the toolbox ---
let choosingTools = false;
function renderToolbox() {
    const pins = pinnedTools();
    $('tb-title').textContent = choosingTools ? `Pick up to ${MAX_PINNED_TOOLS} for the dashboard` : 'Toolbox';
    $('tb-choose').textContent = choosingTools ? 'Done' : 'Choose shortcuts';
    $('tools-ui').classList.toggle('choosing', choosingTools);
    $('tb-grid').innerHTML = TOOL_ROWS.map(([name, tools]) => `<span class="tb-row" aria-hidden="true">${name}</span>` + tools.map(([id, label, icon]) => {
        const on = choosingTools ? pins.includes(id) : id === 'quiet' && notices.quiet === 'asked';
        const count = id === 'alerts' && notices.unread ? `<b class="count">${notices.unread}</b>` : '';
        const pressed = choosingTools || id === 'quiet' ? ` aria-pressed="${on}"` : '';
        return `<button type="button" class="tb-tool row-${name.toLowerCase()}${on ? ' on' : ''}" data-tool="${id}"${pressed}>${iconSvg(icon)}<span>${label}</span>${count}</button>`;
    }).join('')).join('');
}
$('tb-grid').addEventListener('click', e => {
    const id = e.target.closest('[data-tool]')?.dataset.tool;
    if (!id) return;
    if (!choosingTools) { TOOLS[id].run(); return; }
    let pins = pinnedTools();
    if (pins.includes(id)) pins = pins.filter(p => p !== id);
    else if (pins.length < MAX_PINNED_TOOLS) pins = pins.concat(id);
    else { $('tb-title').textContent = `That's ${MAX_PINNED_TOOLS} already. Take one off first`; return; }
    prefs.dash_tools = pins;
    call('set_dash_tools', pins);
    renderToolbox();
    $('tb-grid').querySelector(`[data-tool="${id}"]`).focus({ preventScroll: true });
});
// Arrow keys move around the grid: five tools to a row
$('tb-grid').addEventListener('keydown', e => {
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 5, ArrowUp: -5 }[e.key];
    if (!step) return;
    e.preventDefault();
    const all = [...$('tb-grid').querySelectorAll('[data-tool]')], at = all.indexOf(document.activeElement);
    all[at + step]?.focus({ preventScroll: true });
});
$('tb-choose').addEventListener('click', () => { choosingTools = !choosingTools; renderToolbox(); });
$('tb-search').addEventListener('click', () => call('open_command_bar'));

function toggleQuiet() {
    const quiet = notices.quiet !== 'asked';
    call('quiet_for', quiet ? 60 : 0);
    showToast(quiet ? 'Quiet for an hour' : 'Quiet time is over', 'toast', 2200);
    if (quiet) lumiState.react('nod');
    collapseSoon();
}

// --- opening one of these panels ---
const PANEL_HEIGHT = { tools: 336, controls: 254 };  // the others fit what's in them
function openTool(name) {
    if (permissionRequests.length) return;
    if (name === 'tools') { choosingTools = false; renderToolbox(); }
    else if (name === 'controls') loadControls();
    else if (name === 'clips') call('clips').then(renderClips);
    else if (name === 'remind') call('reminders_list').then(items => renderReminders(items || []));
    else if (name === 'alerts') renderAlerts();
    else if (name === 'stopwatch') renderStopwatch();
    else return;
    if (PANEL_HEIGHT[name]) sizePanel(PANEL_HEIGHT[name]);
    else if (state !== name) sizePanel(130);  // grows once its list is drawn
    window.updateState({ state: name });
    if (name === 'alerts') { fitList('alerts', 'al-list', 62); call('notices_seen'); }
    if (name === 'remind') setTimeout(() => $('rm-text').focus(), 30);
}
function sizePanel(height) { dom.island.style.height = height + 'px'; if (state !== 'idle') placeLumi(); trackHitAreas(500); }
// A panel with a list is as tall as the list, up to a limit; then the list scrolls
function fitList(panel, list, extra, max = 264) {
    if (state !== panel) return;
    const el = $(list);
    el.style.height = 'auto';
    const height = Math.min(max, el.scrollHeight);
    el.style.height = height + 'px';
    sizePanel(height + extra);
}
document.querySelectorAll('[data-close-panel]').forEach(b => b.addEventListener('click', () => collapse()));

// --- volume, microphone, brightness and the PC's figures ---
async function loadControls() {
    const now = await call('controls');
    if (!now) return;
    renderStats(now.stats);
    showVolumeRow(now.volume);
    showMicRow(now.mic);
    $('ct-brightness-row').hidden = now.brightness === null;
    if (now.brightness !== null) { $('ct-brightness').value = now.brightness; fillRange($('ct-brightness')); }
    if (state === 'controls') sizePanel(PANEL_HEIGHT.controls - (now.brightness === null ? 50 : 0));
}
function showVolumeRow(volume) {
    $('ct-volume').disabled = $('ct-mute').disabled = !volume;
    if (!volume) return;
    $('ct-volume').value = volume.level;
    fillRange($('ct-volume'));
    $('ct-mute').setAttribute('aria-pressed', volume.muted);
    $('ct-mute').setAttribute('aria-label', volume.muted ? 'Unmute sound' : 'Mute sound');
    $('ct-mute').querySelector('use').setAttribute('href', volume.muted ? '#i-mute' : '#i-volume');
}
function showMicRow(mic) {
    const b = $('ct-mic');
    b.disabled = !mic;
    b.setAttribute('aria-pressed', !!(mic && mic.muted));
    b.querySelector('use').setAttribute('href', mic && mic.muted ? '#i-micoff' : '#i-mic');
    b.querySelector('span').textContent = !mic ? 'No mic' : mic.muted ? 'Mic off' : 'Mic on';
    b.setAttribute('aria-label', !mic ? 'No microphone' : mic.muted ? 'Microphone is off for every app. Turn it on' : 'Microphone is on. Turn it off for every app');
    b.title = mic && mic.muted ? 'Off for every app' : '';
}
// While a slider moves, only the newest value is sent, one at a time
function sendLatest(method, after) {
    let busy = false, next = null;
    const send = async value => {
        if (busy) { next = value; return; }
        busy = true;
        const result = await call(method, value);
        busy = false;
        if (next !== null) { const v = next; next = null; send(v); } else after(result);
    };
    return send;
}
const sendVolume = sendLatest('set_volume', v => { if (v) showVolumeRow(v); });
const sendBrightness = sendLatest('set_brightness', () => {});
$('ct-volume').addEventListener('input', e => sendVolume(+e.target.value));
$('ct-brightness').addEventListener('input', e => sendBrightness(+e.target.value));
$('ct-mute').addEventListener('click', () => call('mute_volume', $('ct-mute').getAttribute('aria-pressed') !== 'true').then(v => { if (v) showVolumeRow(v); }));
$('ct-mic').addEventListener('click', () => call('mute_microphone', $('ct-mic').getAttribute('aria-pressed') !== 'true').then(showMicRow));

// --- recent copies ---
function renderClips(clips) {
    clips = clips || { on: false, items: [] };
    $('cl-clear').hidden = !clips.items.length;
    $('cl-off').hidden = !clips.on;
    $('cl-intro').hidden = clips.on && clips.items.length > 0;
    $('cl-on').hidden = clips.on;
    $('cl-text').textContent = clips.on ? 'Copy some text anywhere and it shows up here.'
        : 'I can keep the last 25 pieces of text you copy, so you can copy them again. They stay in memory on this PC and are gone when I close. Copies that password managers mark as private are skipped.';
    $('cl-list').replaceChildren(...clips.items.map(item => {
        const row = document.createElement('li'), copy = document.createElement('button'), remove = document.createElement('button');
        copy.type = remove.type = 'button';
        copy.className = 'row-main ellipsis';
        copy.textContent = item.text;
        copy.title = 'Copy again';
        copy.addEventListener('click', () => call('clip_copy', item.id).then(ok => { showToast(ok ? 'Copied' : "Couldn't copy that"); collapse(); }));
        remove.className = 'row-x';
        remove.innerHTML = iconSvg('close');
        remove.setAttribute('aria-label', 'Forget this copy');
        remove.addEventListener('click', () => call('clip_remove', item.id));
        row.append(copy, remove);
        return row;
    }));
    fitList('clips', 'cl-list', clips.on && clips.items.length ? 62 : clips.on ? 84 : 158);
}
$('cl-on').addEventListener('click', () => call('clips_on', true).then(renderClips));
$('cl-off').addEventListener('click', () => call('clips_on', false).then(renderClips));
$('cl-clear').addEventListener('click', () => call('clips_clear'));

// --- reminders ---
function renderReminders(items) {
    $('rm-list').replaceChildren(...items.map(item => {
        const row = document.createElement('li'), text = document.createElement('span'), when = document.createElement('small'), cancel = document.createElement('button');
        text.className = 'row-main ellipsis';
        text.textContent = item.text;
        when.textContent = item.when;
        cancel.type = 'button';
        cancel.className = 'row-x';
        cancel.innerHTML = iconSvg('close');
        cancel.setAttribute('aria-label', `Cancel the reminder: ${item.text}`);
        cancel.addEventListener('click', () => call('reminder_cancel', item.id).then(() => call('reminders_list')).then(left => renderReminders(left || [])));
        row.append(text, when, cancel);
        return row;
    }));
    fitList('remind', 'rm-list', items.length ? 150 : 140, 180);
}
$('rm-chips').addEventListener('click', async e => {
    const minutes = +e.target.closest('[data-min]')?.dataset.min;
    if (!minutes) return;
    const result = await call('remind_in', $('rm-text').value, minutes);
    if (!result || result.error) { $('rm-note').textContent = (result && result.error) || "Couldn't save the reminder"; return; }
    $('rm-text').value = '';
    $('rm-note').textContent = '';
    showToast(`Reminder set for ${result.set}`, 'toast', 2400);
    lumiState.react('nod');
    collapse();
});
$('rm-text').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('rm-chips').firstElementChild.focus(); } });

// --- stopwatch: counts from the clock, so it is right however long the island was hidden ---
const stopwatch = { from: 0, kept: 0, laps: [], timer: null };
const stopwatchRunning = () => stopwatch.from > 0;
const stopwatchMs = () => stopwatch.kept + (stopwatch.from ? Date.now() - stopwatch.from : 0);
function clockText(ms, tenths) {
    const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), two = n => String(n).padStart(2, '0');
    return (h ? h + ':' + two(Math.floor(s / 60) % 60) : Math.floor(s / 60)) + ':' + two(s % 60) + (tenths ? '.' + Math.floor(ms % 1000 / 100) : '');
}
function renderStopwatch() {
    const ms = stopwatchMs(), running = stopwatchRunning();
    $('sw-time').textContent = clockText(ms, true);
    $('sw-go').textContent = running ? 'Pause' : ms ? 'Carry on' : 'Start';
    $('sw-lap').textContent = running ? 'Lap' : 'Reset';
    $('sw-lap').disabled = !ms;
    const height = 172;
    if (state === 'stopwatch' && dom.island.style.height !== height + 'px') sizePanel(height);
    renderLaps(ms);
}
// Ten times a second while its panel is open, once a second in the compact island, and not at all out of sight
function tickStopwatch() {
    clearTimeout(stopwatch.timer);
    if (!stopwatchRunning()) return;
    if (state === 'stopwatch') renderStopwatch();
    else if (!windowHidden) $('sw-compact').textContent = clockText(stopwatchMs());
    stopwatch.timer = setTimeout(tickStopwatch, state === 'stopwatch' ? 100 : 1000 - stopwatchMs() % 1000);
}
$('sw-go').addEventListener('click', () => {
    if (stopwatchRunning()) { stopwatch.kept = stopwatchMs(); stopwatch.from = 0; }
    else stopwatch.from = Date.now();
    renderStopwatch();
    tickStopwatch();
});
$('sw-lap').addEventListener('click', () => {
    if (stopwatchRunning()) stopwatch.laps.push(stopwatchMs() - stopwatch.laps.reduce((sum, lap) => sum + lap, 0));
    else Object.assign(stopwatch, { kept: 0, laps: [] });
    renderStopwatch();
});

// --- notifications: a preview on the compact island, then the history ---
let notices = { items: [], unread: 0, quiet: '', windows: false, problem: '' };
let notice = null, noticeTimer = null, waitingNotice = null;
const openedApps = new Set(), openedNotices = new Set();
const noticeAge = at => {
    const minutes = Math.floor((Date.now() / 1000 - at) / 60);
    return minutes < 1 ? 'now' : minutes < 60 ? `${minutes} min` : new Date(at * 1000).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
};
function setNotices(next) {
    notices = Object.assign(notices, next || {});
    $('more-count').hidden = !notices.unread;
    $('more-count').textContent = notices.unread > 9 ? '9+' : notices.unread;
    if (notice && notice.id && !notices.items.some(i => i.id === notice.id)) endNotice();
    if (state === 'alerts') renderAlerts();
    if (state === 'tools') renderToolbox();
    if (state === 'idle') renderCompact();
}
// Lumi notices first, then the island opens up to say what it is
function showNotice(next) {
    if (state !== 'idle' || statusActive || currentRun || tourStep >= 0 || windowHidden) { waitingNotice = { ...next, late: Date.now() + 120000 }; return; }
    waitingNotice = null;
    if (!notice) lumiState.react('notice');
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => {
        if (state !== 'idle' || statusActive) { waitingNotice = { ...next, late: Date.now() + 120000 }; return; }
        notice = next;
        $('nt-app').textContent = next.app + (next.waiting > 1 ? `, and ${next.waiting - 1} more` : '');
        $('nt-title').textContent = [next.title, next.body].filter(Boolean).join(': ').replace(/\s+/g, ' ');
        $('nt-badge').textContent = (next.app || '?')[0].toUpperCase();
        $('nt-live').textContent = `${next.app}: ${next.title}`;
        renderCompact();
        trackHitAreas(500);
        noticeTimer = setTimeout(leaveNotice, 5500);
    }, notice ? 0 : 350);
}
function leaveNotice() {
    if (overIsland) { noticeTimer = setTimeout(leaveNotice, 1500); return; }  // you're reading it
    endNotice();
}
function endNotice() {
    clearTimeout(noticeTimer);
    if (!notice) return;
    notice = null;
    if (state === 'idle') renderCompact();
    trackHitAreas(500);
}
// One that arrived while a panel was open or Lumi was busy gets its turn afterwards, if it's still news
function showWaitingNotice() {
    const next = waitingNotice;
    if (!next || state !== 'idle' || statusActive || currentRun || toast || windowHidden) return;
    waitingNotice = null;
    if (Date.now() < next.late && (!next.id || notices.items.some(i => i.id === next.id && !i.seen))) showNotice(next);
}
$('nt-close').addEventListener('click', e => {
    e.stopPropagation();
    const id = notice && notice.id;
    endNotice();
    if (id) call('notice_dismiss', id);
});

const QUIET_WHY = { asked: 'Quiet for now', focus: 'Quiet while you focus', hours: 'Quiet hours', screen: '' };
function alertButton(label, run) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.addEventListener('click', e => { e.stopPropagation(); run(); });
    return b;
}
function alertRow(item, more) {
    const row = document.createElement('li'), head = document.createElement('div'), app = document.createElement('b'), when = document.createElement('small');
    const text = document.createElement('button'), acts = document.createElement('div');
    row.className = 'alert' + (openedNotices.has(item.id) ? ' open' : '') + (item.urgent ? ' urgent' : '');
    head.className = 'al-top';
    app.textContent = item.app;
    when.textContent = item.snoozed ? 'Snoozed' : noticeAge(item.at);
    head.append(app, when);
    text.type = 'button';
    text.className = 'al-text';
    text.textContent = [item.title, item.body].filter(Boolean).join('\n');
    text.setAttribute('aria-expanded', openedNotices.has(item.id));
    text.addEventListener('click', () => { openedNotices.has(item.id) ? openedNotices.delete(item.id) : openedNotices.add(item.id); renderAlerts(); });
    acts.className = 'al-acts';
    if (item.can_open) acts.append(alertButton(`Open ${item.app}`, () => { call('notice_open', item.id); collapseSoon(); }));
    if (!item.snoozed) acts.append(alertButton('Snooze 10 min', () => call('notice_snooze', item.id)));
    acts.append(alertButton('Dismiss', () => call('notice_dismiss', item.id)));
    if (item.source === 'windows') acts.append(alertButton('Mute this app', () => call('notice_mute_app', item.app)));
    if (more) acts.append(alertButton(openedApps.has(item.app) ? 'Show fewer' : `${more} more`, () => {
        openedApps.has(item.app) ? openedApps.delete(item.app) : openedApps.add(item.app); renderAlerts(); }));
    row.append(head, text, acts);
    return row;
}
function renderAlerts() {
    const focused = document.activeElement, byApp = new Map();
    for (const item of notices.items) byApp.set(item.app, (byApp.get(item.app) || []).concat(item));  // newest first
    $('al-list').replaceChildren(...[...byApp.values()].flatMap(items =>
        (openedApps.has(items[0].app) ? items : items.slice(0, 1)).map((item, i) => alertRow(item, i ? 0 : items.length - 1))));
    if (!notices.items.length || notices.problem) {
        const row = document.createElement('li'), text = document.createElement('span');
        row.className = 'al-note';
        text.textContent = notices.problem || (notices.windows ? 'Nothing new. Notifications you get will be kept here until I close.'
            : 'I can show the notifications Windows gives you here too. I read them on this PC only and never send or save them.');
        row.append(text);
        if (!notices.windows) row.append(alertButton('Turn on', () => call('notices_windows', true)));
        else if (notices.problem) row.append(alertButton('Windows settings', () => call('open_notification_settings')));
        $('al-list').append(row);
    }
    $('al-quiet').textContent = notices.quiet === 'asked' ? 'End quiet' : 'Quiet 1 hour';
    $('al-why').textContent = QUIET_WHY[notices.quiet] || '';
    $('al-clear').hidden = !notices.items.length;
    fitList('alerts', 'al-list', 62);
    if (state === 'alerts' && focused && !focused.isConnected) $('al-quiet').focus({ preventScroll: true });
}
$('al-quiet').addEventListener('click', () => call('quiet_for', notices.quiet === 'asked' ? 0 : 60));
$('al-clear').addEventListener('click', () => { openedApps.clear(); openedNotices.clear(); call('notices_clear'); });
renderDashTools();
