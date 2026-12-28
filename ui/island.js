const $ = id => document.getElementById(id);
const dom = {
    island: $('island'), lumi: $('lumi-container'), lumiBody: $('lumi-body'), bubble: $('speech-bubble'),
    eyes: $('lumi-eyes'), skin: $('lumi-skin'), mic: $('mic-btn'), notesUi: $('notes-ui'),
    ramRing: $('ram-ring'), batRing: $('bat-ring'), ramVal: $('ram-val'), ramLabel: $('ram-label'),
    batVal: $('bat-val'), batLabel: $('bat-label'), netIcon: $('net-icon'), netVal: $('net-val'),
    statusUi: $('status-ui'), statusIcon: $('status-icon'), statusText: $('status-text'),
    toastText: $('toast-text'), volumeIcon: $('volume-icon'), volumeBar: $('volume-bar'), volumeVal: $('volume-val'),
    focusTime: $('focus-timer'), focusLabel: $('focus-label'), 
    mediaArt: $('media-art'), mediaTitle: $('media-title'), mediaEq: $('media-eq'),
    musicUi: $('music-ui'), albumArt: $('album-art'), trackTitle: $('track-title'), trackSub: $('track-sub'),
    btnPlay: $('btn-play'), playIcon: $('play-icon'),
    notesArea: $('notes-area'), saveMsg: $('save-msg'),
    cmdInput: $('cmd-input'), cmdPins: $('cmd-pins'), cmdResults: $('cmd-results'),
    card: $('card'), cardText: $('card-text'), cardStep: $('card-step'), cardPrimary: $('card-primary'), cardSecondary: $('card-secondary'),
    fpUi: $('focuspanel-ui'), fpTitle: $('fp-title'), fpToday: $('fp-today'), fpChips: $('fp-chips'), fpStart: $('fp-start'), fpTime: $('fp-time'),
    chatLog: $('chat-log'), chatForm: $('chat-form'), chatInput: $('chat-input'),
    focusAgent: $('focus-agent'), agentCurrent: $('agent-current'), agentDots: $('agent-dots'), agTabs: $('ag-tabs'), agSession: $('ag-session'), agTitle: $('ag-title'),
    agSub: $('ag-sub'), agNodes: $('ag-nodes'), agEmpty: $('ag-empty'), agInput: $('ag-input'), agEdits: $('ag-edits'), agFolder: $('ag-folder'),
    agFolderName: $('ag-folder-name'), agPick: $('ag-pick'), agChat: $('ag-chat'), agChatId: $('ag-chat-id'), agNew: $('ag-new'),
    agLumi: $('ag-lumi'), agConfirm: $('ag-confirm'), agConfirmText: $('ag-confirm-text')
};
const api = () => window.pywebview && window.pywebview.api;
const nameFixedText = createNamer(document.body);  // made now, before anything is added to the page
function call(name, ...args) { const a = api(); return a && a[name] ? a[name](...args) : Promise.resolve(null); }

const EXPANDED = ['dashboard', 'notes', 'music', 'menu', 'command', 'focus', 'chat', 'agents', 'permission', 'action',
    'tools', 'controls', 'clips', 'remind', 'stopwatch', 'alerts'];
// These panels hold text you select with the mouse, so only their headers drag the window
const TOOL_PANELS = ['tools', 'controls', 'clips', 'remind', 'stopwatch', 'alerts'];  // island-tools.js
const TEXT_PANELS = ['notes', 'command', 'chat', 'agents', 'permission', 'action', ...TOOL_PANELS];
// Panels whose height is set here from what's in them; the others have theirs in island.css
const SIZED_PANELS = ['command', 'chat', 'agents', ...TOOL_PANELS];
// Where Lumi sits under each island size (the command bar's and chat's heights vary, see lumiTop)
const LUMI_TOP = { idle: 60, dashboard: 214, music: 170, notes: 206, menu: 90, focus: 222 };

let state = 'idle';
let prefs = { motion: 'system', lumi_visible: true, scroll_volume: true, hotkey: 'Win+Alt+Space' };
let focusRunning = false;
let focusKind = 'focus';      // 'focus' or 'break' while running
let focusInfo = { today: { minutes: 0, sessions: 0 }, last_minutes: 25, durations: [15, 25, 45, 60] };
let focusMinutes = 25;        // the length picked in the focus panel
let statusActive = false;     // listening, thinking or speaking is showing in the compact island
let media = { active: false };
let agents = { sessions: [], running: false, available: {} };  // Claude Code and Codex sessions (agents.py)
let permissionRequests = [];
let previewAmbient = null;  // a mood being tried out from Settings
let toast = null;             // { kind: 'toast' | 'volume' } while a short confirmation shows
let chatWaiting = false;
let chatToken = 0;
let lastQuestion = '', lastRunSource = '';  // for "Try again"
let failedRuns = 0;  // failed requests in a row            // which typed question the chat panel is waiting for (a stopped one is ignored)      // a typed question is with Gemini
let away = false;             // no keyboard or mouse input anywhere for 10 minutes (reported by Python)
let pendingQuestion = null;   // asked from the command bar; sent once the chat panel opens
let bubbleTimer = null, collapseTimer = null, saveTimeout = null, toastTimer = null;

function escapeHtml(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

// --- SPEECH BUBBLE ---
// time 0 keeps the bubble up until the next status arrives (e.g. while Lumi is speaking)
function showBubble(text, time = 4000, isError = false) {
    clearTimeout(bubbleTimer);
    dom.bubble.textContent = text;
    dom.bubble.classList.remove('heard');
    dom.bubble.classList.toggle('error', isError);
    dom.bubble.classList.add('visible');
    syncPeek();
    if (time) bubbleTimer = setTimeout(hideBubble, time);
    trackHitAreas(400);
}
function hideBubble() { clearTimeout(bubbleTimer); dom.bubble.classList.remove('visible'); syncPeek(); trackHitAreas(400); }

// --- CARD (tour steps, and questions like "Take a break?") ---
let cardActions = null, cardShrinkingTo = null, cardShrinkTimer = null, cardDrawnAt = 0;
let reminderShowing = null, reminderSeen = null;
const CARD_LINGER_MS = 250;  // long enough for the click area behind the card to be repainted
function showCard({ html, step = '', primary, secondary, onPrimary, onSecondary, choices = [] }) {
    if (permissionRequests.length) return;
    hideBubble();
    cardActions = { onPrimary, onSecondary };
    reminderShowing = null;  // whatever this card is, it replaces a reminder (which comes back shortly)
    // How tall the card on screen is now (0 if there's none)
    const before = getComputedStyle(dom.card).display === 'none' ? 0 : dom.card.getBoundingClientRect().height;
    clearTimeout(cardShrinkTimer);
    cardShrinkingTo = null;
    dom.card.style.minHeight = '';
    dom.cardText.innerHTML = html;
    dom.cardStep.textContent = step;
    dom.cardPrimary.textContent = primary || '';
    dom.cardPrimary.style.display = primary ? '' : 'none';
    $('card-choices').replaceChildren(...choices.map(choice => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = choice.text;
        button.title = choice.label;
        button.setAttribute('aria-label', choice.label);
        button.addEventListener('click', () => { hideCard(); choice.run(); });
        return button;
    }));
    dom.cardSecondary.textContent = secondary || '';
    dom.cardSecondary.style.display = secondary ? '' : 'none';
    dom.card.classList.add('visible');
    if (!before) cardDrawnAt = performance.now() + 100;  // its click area is painted after the card is on screen, never before
    syncPeek();
    dom.card.style.top = textTop() + 'px';
    const after = dom.card.getBoundingClientRect().height;
    if (after < before - 1) {  // shorter: hold the old height until the smaller paint is up
        cardShrinkingTo = after;
        dom.card.style.minHeight = before + 'px';
        cardShrinkTimer = setTimeout(() => { cardShrinkingTo = null; dom.card.style.minHeight = ''; trackHitAreas(400); }, CARD_LINGER_MS);
    }
    trackHitAreas(400);
}
function hideCard() {
    cardActions = null;
    dom.card.classList.remove('visible');
    document.body.classList.remove('highlight-island', 'show-mic');
    if (window.syncPillNear) syncPillNear();
    syncPeek();
    trackHitAreas(400);
}
dom.cardPrimary.addEventListener('click', () => { const a = cardActions; hideCard(); if (a && a.onPrimary) a.onPrimary(); });
dom.cardSecondary.addEventListener('click', () => { const a = cardActions; hideCard(); if (a && a.onSecondary) a.onSecondary(); });

// --- LUMI ---
// Lumi's look is decided by the state controller (lumi-state.js). This page only reports what's happening:
// the ambient context, the current activity, and one-shot reactions.
const STATE_CLASS = {
    idle: 'mood-idle', listening: 'mood-listening', thinking: 'mood-thinking', speaking: 'mood-speaking',
    success: 'mood-success', greet: 'mood-success greet', celebrate: 'mood-success celebrate', puzzled: 'mood-error',
    music: 'mood-music', focus: 'mood-focus', break: 'mood-break', sleepy: 'mood-sleepy',
    attentive: 'mood-attentive', checking: 'mood-checking', working: 'mood-working', replying: 'mood-replying',
    nod: 'mood-nod', reconsider: 'mood-reconsider', waiting: 'mood-waiting',
    surprised: 'mood-surprised', shy: 'mood-shy', sad: 'mood-sad', giggle: 'mood-giggle', happy: 'mood-happy',
    dizzy: 'mood-dizzy', yawn: 'mood-yawn', notice: 'mood-notice', dance: 'mood-dance', coding: 'mood-coding',
    wink: 'mood-wink', twirl: 'mood-twirl', love: 'mood-love', shield: 'mood-shield', curious: 'mood-curious',
    snowfall: 'mood-snowfall', present: 'mood-present', jingle: 'mood-jingle', brrr: 'mood-brrr', merry: 'mood-merry'
};
// --- SOUNDS (lumi-sounds.js): off until you say yes. Never while Lumi listens or speaks (the mic would hear it),
// never while the island is out of sight (a full-screen app, or Hide 1 hour), and at most one every 1.5 s
const sounds = createLumiSounds();
let windowHidden = false, lastSound = -Infinity;
function soundFor(name) {
    if (!prefs.sounds || windowHidden || !sounds.has(name)) return;
    const activity = lumiState.snapshot().activity;
    if (activity === 'listening' || activity === 'speaking' || dom.lumi.dataset.mic !== undefined) return;
    if (performance.now() - lastSound < 1500) return;
    lastSound = performance.now();
    sounds.play(name, (prefs.sound_volume ?? 60) / 100);
}
// Everything else is Lumi answering something, and must be seen moving even after a long quiet spell
const AT_REST = new Set(['idle', 'relaxed', 'sleepy', 'sleeping', 'dreaming', 'yawn', 'curious', 'mischievous', 'confident', 'stretch', 'playful', 'roll',
    'focus', 'break', 'music', 'dance', 'coding']);
let pageReady = false;  // the last line of this file sets it: nothing below may be used before then
function wakeFor() { if (pageReady) wake(); }
let characterRig = null, characterBehavior = null, gentleUntil = 0;  // gentle: after a rough day's check-in
const lumiState = createLumiState({
    apply: s => { if (!AT_REST.has(s)) wakeFor(s); dom.lumi.className = STATE_CLASS[s] || 'mood-idle'; if(characterRig) characterRig.show(s); queueMicrotask(() => { syncPeek(); trackHitAreas(); syncGaze(); }); },
    onReaction: name => soundFor(name),
    // A stuck "thinking" (nothing heard back for 45 s) never leaves Lumi hanging, and offers a way to try again
    onWatchdog: () => {
        if (currentRun) cancelRun();
        chatWaiting = false;
        statusActive = false;
        if (state === 'idle') renderCompact();
        const retry = lastRunSource === 'chat' && lastQuestion ? () => { pendingQuestion = lastQuestion; call('open_chat'); }
            : lastRunSource === 'voice' ? () => call('start_listening') : null;
        showCard({ html: 'That took too long.', primary: retry ? 'Try again' : 'OK', secondary: retry ? 'Not now' : '', onPrimary: retry });
    }
});
characterRig = createCharacterRig({container:dom.lumi, reduced:()=>intensity !== 'full' || windowHidden, changed:()=>trackHitAreas(400)});
characterBehavior = createCharacterBehavior({
    allowed:()=> {
        const s=lumiState.snapshot();
        return intensity==='full' && Date.now() >= gentleUntil && prefs.lumi_visible && !windowHidden && !document.hidden && state==='idle'
            && !s.activity && (!s.reaction || ['sleepy','sleeping','dreaming'].includes(s.reaction))
            && !focusRunning && !media.playing && !currentRun && !agents.running && !previewing && tourStep<0 && !pc.password;
    },
    personality:()=>prefs.personality || 'playful',
    react:(name,urgent)=>{lumiState.react(name,urgent); syncAmbient();}
});
setInterval(()=>characterBehavior.tick(), 15000);

// --- PEEK: while quiet, Lumi waits tucked under the island and comes out when it has something to say ---
const PEEK_TOP = 27;  // the eyes sit just below the island's edge
// Peeking a little lower when what Lumi wears is on top of its head, so it isn't left behind the island
function peekTop() {
    const worn = $('lumi-accessory');
    if (!worn.childElementCount) return PEEK_TOP;
    const bottom = dom.island.offsetTop + 36;  // the compact island: 34px and its 1px border
    return Math.max(PEEK_TOP, Math.ceil(bottom + 3 - worn.getBBox().y));  // 3px spare for Lumi's breathing
}
let peeking = false, peekTimer = null, previewing = false;
// Settings, "Where Lumi sits": inside the island (island-pill.js) instead of under it
const inPill = () => prefs.lumi_layout === 'pill' && !!prefs.lumi_visible;
function wantsPeek() {
    if (inPill() || previewing || prefs.lumi_idle === 'always' || !prefs.lumi_visible || state !== 'idle' || overIsland || overLumi) return false;
    if (dom.bubble.classList.contains('visible') || dom.card.classList.contains('visible') || tourStep >= 0) return false;
    if (pc.password || pc.downloading) return false;  // out where you can see what it's doing
    const s = lumiState.snapshot();
    return !s.activity && !s.reaction && !currentRun;
}
function syncPeek() {
    clearTimeout(peekTimer);
    if (!wantsPeek()) { setPeek(false); return; }
    if (!peeking) peekTimer = setTimeout(() => { if (wantsPeek()) setPeek(true); }, 1500);  // settle first, then tuck in
}
function setPeek(on) {
    if (on === peeking) return;
    peeking = on;
    document.body.classList.toggle('lumi-peeking', on);
    placeLumi();
    trackHitAreas(500);
    setTimeout(syncGaze, 600);
}
// --- WHAT'S HAPPENING ON THE PC (pcwatch.py, only when turned on in Settings) ---
const pc = { password: false, downloading: false };
function onPc(d) {
    if ('password' in d) pc.password = !!d.password;
    if ('downloading' in d) pc.downloading = !!d.downloading;
    syncAmbient();
    syncPeek();
    if (d.downloaded) {
        reactToContext('notice');
        if (state === 'idle' && !focusRunning && !currentRun && tourStep < 0 && !pc.password) say('Something new just landed in Downloads.', 3500);
    }
}

// --- OUTFITS (lumi-extras.js): headphones for music, an umbrella in rain, a mug in the morning ---
let previewProp = null, shownProps = '';
function syncProps() {
    const worn = previewProp ? [previewProp]
        : lumiProps({ enabled: prefs.outfits !== false, playing: !!(media.active && media.playing), raining: !!prefs.raining, hour: new Date().getHours() })
        .filter(name => !inPill() || name === 'headphones');  // there's no room in the pill for what Lumi holds
    if (worn.join() === shownProps) return;
    shownProps = worn.join();
    $('lumi-props').innerHTML = worn.map(name => LUMI_PROP_ART[name]).join('');  // fixed art from lumi-extras.js
}
setInterval(syncProps, 60000);  // the morning mug comes and goes with the clock

// What's true about the PC right now; shown whenever Lumi isn't busy or reacting
function syncAmbient() {
    lumiState.setAmbient(previewAmbient || (pc.password ? 'shield'  // not looking, whatever else is going on
        : state === 'music' ? 'music'
        : pc.downloading ? 'curious'
        : agents.running ? 'coding'  // glasses on while Claude Code or Codex works
        : focusRunning ? (focusKind === 'break' ? 'break' : 'focus')
        : away ? 'sleepy'
        : media.active && media.playing && intensity !== 'off' ? 'dance'  // Lumi dances while music plays
        : characterBehavior && characterBehavior.snapshot().sleepStage===2 ? 'sleeping' : 'idle'));
}
// A short happy hop after Lumi does something for you
// Over Christmas (prefs.christmas: seasonal dress-up on, 18-26 December) it's a present instead
function celebrate() { lumiState.react(prefs.christmas ? 'present' : 'success'); }

// --- ACTIVITY (real steps of a request, from activity.py) ---
// Each request is a run; events carry the run id and a sequence number, so late or repeated ones are ignored.
let currentRun = null, lastSeq = 0, runErrorShown = false;
let typingEl = null, streamEl = null;  // the chat panel's "working" line and the reply being streamed
const ACTIVITY_LOOK = { thinking: ['thinking', 'i-dots'], checking: ['checking', 'i-search'], working: ['working', 'i-spin'],
                        waiting: ['thinking', 'i-dots'] };
const cancelledRuns = new Set();  // runs you stopped: anything still arriving from them is ignored

// Esc or a stop button while Lumi is working: the run ends at once, with no reaction
function cancelRun() {
    if (!currentRun && !chatWaiting) return false;
    if (currentRun) cancelledRuns.add(currentRun);
    call('cancel_run');
    lumiState.setActivity(null);
    hideActivityLabel();
    if (typingEl) { typingEl.remove(); typingEl = null; }
    if (chatWaiting) {
        // The chat is free at once: the stopped question's reply, if it still arrives, is ignored
        chatToken++;
        chatWaiting = false;
        setSendButton(false);
        if (streamEl) { streamEl.classList.add('stopped'); streamEl = null; }
        addMessage('note', 'Stopped');
    }
    return true;
}
// Live voice: mute keeps the conversation open and sends nothing from your microphone
let liveVoice = false;
function showMuted(muted) {
    $('status-mute').setAttribute('aria-pressed', muted);
    $('status-mute').querySelector('use').setAttribute('href', muted ? '#i-micoff' : '#i-mic');
    $('status-mute').title = muted ? 'Unmute' : 'Mute';
}
$('status-mute').addEventListener('click', e => {
    e.stopPropagation();
    call('mute_live', !dom.statusUi.classList.contains('muted')).then(muted => {
        if (!statusActive || !liveVoice) return;
        if (muted) setStatus('muted', 'i-micoff', 'Muted'); else setStatus('listening', 'i-mic', 'Listening');
        showMuted(!!muted);
    });
});
$('status-stop').addEventListener('click', e => { e.stopPropagation(); cancelRun(); });

// Small reactions to what happens on the PC (music starting, a break beginning); only while Lumi isn't busy,
// and at most one every 20 s so they stay a nice surprise
let lastContextReaction = -Infinity;
function reactToContext(name) {
    const s = lumiState.snapshot();
    if (s.activity || s.reaction || currentRun || performance.now() - lastContextReaction < persona().contextGap) return;
    lastContextReaction = performance.now();
    lumiState.react(name);
}
// Over Christmas it snows on Lumi every 4-8 minutes, while it's quiet and you're around
(function snow() {
    setTimeout(() => {
        if (prefs.christmas && state === 'idle' && intensity !== 'off' && !document.body.classList.contains('resting')) reactToContext('snowfall');
        snow();
    }, 240000 + Math.random() * 240000);
})();

function onActivity(e) {
    if (e.phase === 'run_started') {
        currentRun = e.run; lastSeq = e.seq; runErrorShown = false; lastReceipt = ''; lastRunSource = e.source;
        lumiState.setActivity('attentive');
        if (state === 'idle') renderCompact();
        return;
    }
    if (e.run !== currentRun || e.seq <= lastSeq) return;
    lastSeq = e.seq;
    switch (e.phase) {
        case 'listening': lumiState.setActivity('listening'); return;
        case 'transcribing':
        case 'understanding':
            // You've stopped talking: the pill must not go on saying "Listening" while Lumi works out the answer
            if (e.source === 'voice' && statusActive) dom.statusUi.classList.remove('listening');
            showActivity('thinking', e.label); return;
        case 'tool_started': showActivity(e.kind === 'lookup' ? 'checking' : 'working', e.label); return;
        // Lumi asked something and waits for your answer (for approvals and choices; no time limit)
        case 'needs_input': showActivity('waiting', e.label); return;
        case 'tool_finished':
            lumiState.react(e.reaction || (e.status === 'ok' ? 'nod' : 'reconsider'));
            addReceipt(e.status, e.receipt, e.kind);
            return;
        case 'responding':
            // Typed answers stream in with a moving mouth; spoken ones switch to "speaking" when the voice starts
            if (e.source === 'chat') { lumiState.setActivity('replying'); hideActivityLabel(); }
            return;
        case 'run_finished':
            currentRun = null;
            lumiState.setActivity(null);
            hideActivityLabel();
            if (state === 'idle') renderCompact();
            if (e.status === 'ok' && lastReceipt && state === 'idle') showToast(lastReceipt, 'toast', 2200);
            failedRuns = e.status === 'error' ? failedRuns + 1 : e.status === 'ok' ? 0 : failedRuns;
            if (e.status === 'error' && !runErrorShown) { lumiState.react(failedRuns >= 2 ? 'sad' : 'puzzled'); runErrorShown = true; }
            return;
    }
}

// The label goes in the compact island, or on the chat panel's "working" line while the chat is open
function showActivity(look, label) {
    lumiState.setActivity(look);
    if (!label) return;
    if (state === 'chat') { if (typingEl) { typingEl.textContent = label; typingEl.classList.add('labelled'); } return; }
    if (state !== 'idle' || (statusActive && dom.statusUi.classList.contains('listening'))) return;
    const [kind, icon] = ACTIVITY_LOOK[look];
    setStatus(kind, icon, label);
    statusActive = true;
    dom.island.setAttribute('aria-label', `${petName()}: ${label}`);
    renderCompact();
}
function hideActivityLabel() {
    if (!statusActive || !['thinking', 'checking', 'working', 'done'].some(k => dom.statusUi.classList.contains(k))) return;
    statusActive = false;
    if (state === 'idle') renderCompact();
}
// A receipt says what a tool did: a line in the chat; in the compact island it replaces the label inside the same
// shape (so the pill doesn't jump and Stop stays), and the last one is confirmed once the request ends
let lastReceipt = '';
function addReceipt(status, text, kind) {
    if (!text) return;
    if (state === 'chat') {
        const div = document.createElement('div');
        div.className = 'receipt ' + (status === 'ok' ? 'ok' : 'failed');
        div.textContent = text;
        dom.chatLog.insertBefore(div, typingEl && typingEl.parentNode === dom.chatLog ? typingEl : null);
        layoutChat();
    } else if (status === 'ok') {
        if (kind === 'lookup') return;  // what Lumi looked up is in its answer
        lastReceipt = text;
        if (currentRun && statusActive && state === 'idle') setStatus('done', 'i-check', text);
    } else {
        showBubble(text, 3500, true);
    }
}
// A typed reply arriving piece by piece
function onChatDelta(d) {
    if (cancelledRuns.has(d.run) || d.run !== currentRun && currentRun !== null) return;
    if (d.run === currentRun) lumiState.setActivity('replying');  // text still arriving counts as progress for the watchdog
    if (state !== 'chat') return;
    if (!streamEl) {
        if (typingEl) { typingEl.remove(); typingEl = null; }
        streamEl = addMessage('lumi', '');
    }
    setMessageText(streamEl, d.text);
    layoutChat();
}

// --- VOICE LEVELS (levels.py): the listening ring follows your voice, the mouth follows Lumi's ---
// Kept in custom properties (--mic, --voice) and data attributes on Lumi, which mood changes leave alone
const levelTimers = {};
function onLevel(d) {
    const kind = d.kind === 'mic' ? 'mic' : 'voice', prop = '--' + kind;
    clearTimeout(levelTimers[kind]);
    clearTimeout(levelTimers[kind + '-pulse']);
    if (d.end || intensity === 'off') {
        delete dom.lumi.dataset[kind];
        dom.statusUi.classList.remove('hears');
        dom.lumi.style.setProperty(prop, 0);
        return;
    }
    dom.lumi.dataset[kind] = '';
    dom.statusUi.style.setProperty('--level', d.value);
    dom.statusUi.classList.add('hears');
    dom.lumi.style.setProperty(prop, d.value);
    // A word starting opens the mouth; it nearly closes again until the next word
    if (d.pulse) levelTimers[kind + '-pulse'] = setTimeout(() => dom.lumi.style.setProperty(prop, 0.15), 140);
    // Levels that stop without an "end" (say, a lost message) hand back to the normal animation
    levelTimers[kind] = setTimeout(() => onLevel({ kind, end: true }), d.pulse ? 1500 : 600);
}
// --- SPEECH (speech.py): Lumi's natural voice arrives as MP3 pieces; they play in order, and the mouth follows the sound ---
const speech = { id: null, queue: [], audio: null, last: false, ctx: null, meter: null };
function onSpeech(d) {
    if (d.id !== speech.id) { stopSpeech(); speech.id = d.id; }
    if (d.audio) speech.queue.push(d.audio);
    if (d.last) speech.last = true;
    if (!speech.audio) playNextPiece();
}
function playNextPiece() {
    clearInterval(speech.meter);
    const next = speech.queue.shift();
    if (!next) {
        speech.audio = null;
        if (speech.last) finishSpeech();  // otherwise the next piece is still on its way
        return;
    }
    const audio = speech.audio = new Audio('data:audio/mpeg;base64,' + next);
    audio.onended = audio.onerror = () => { if (speech.audio === audio) playNextPiece(); };
    try {
        // The mouth opens with the loudness of what's playing, about 12 times a second
        speech.ctx = speech.ctx || new AudioContext();
        const analyser = speech.ctx.createAnalyser(), samples = new Float32Array(1024);
        analyser.fftSize = 1024;
        speech.ctx.createMediaElementSource(audio).connect(analyser).connect(speech.ctx.destination);
        speech.meter = setInterval(() => {
            analyser.getFloatTimeDomainData(samples);
            const rms = Math.sqrt(samples.reduce((sum, v) => sum + v * v, 0) / samples.length);
            onLevel({ kind: 'voice', value: Math.min(1, Math.round(rms * 500) / 100) });
        }, 80);
    } catch (e) { /* no meter: Lumi's mouth uses its own loop */ }
    audio.play().catch(() => { if (speech.audio === audio) playNextPiece(); });
}
function finishSpeech() {
    const id = speech.id;
    stopSpeech();
    if (id !== null) call('speech_done', id);
}
function stopSpeech() {
    clearInterval(speech.meter);
    if (speech.audio) { speech.audio.onended = speech.audio.onerror = null; speech.audio.pause(); }
    Object.assign(speech, { id: null, queue: [], audio: null, last: false });
    onLevel({ kind: 'voice', end: true });
}

function celebrateMilestone() { if (prefs.celebrations) lumiState.react('celebrate'); }

// --- SMALL SIGNS OF LIFE ---
// How much Lumi moves: 'full', 'subtle' or 'off', from the Motion setting and Windows' reduced-motion setting
let intensity = 'full';
let saver = false;
const reducedMotionQuery = matchMedia('(prefers-reduced-motion: reduce)');
function resolveIntensity() {
    const m = prefs.motion;
    if (m === 'system') return reducedMotionQuery.matches ? 'off' : saver ? 'subtle' : 'full';  // calmer on Windows' battery saver
    if (m === 'reduced') return 'off'; // older setting name
    return ['full', 'subtle', 'off'].includes(m) ? m : 'full';
}
// Greeting: once a day on first open, and when you come back after being away
const MERRY = 'Merry Christmas';  // Python's greeting on 25 December (api.py), which gets its own moment
function greet(text) {
    lumiState.react(text === MERRY ? 'merry' : 'greet');
    if (text && state === 'idle' && !statusActive) showToast(text, 'toast', 2200);
}
// Eyes briefly look somewhere, unless Lumi is busy with something else
let eyesBusyUntil = 0, lastPointerMove = 0;
function lookBriefly(x, y, ms) {
    if (intensity === 'off' || !dom.lumi.classList.contains('mood-idle')) return;
    dom.eyes.style.transform = `translate(${x}px, ${y}px)`;
    eyesBusyUntil = performance.now() + ms;
    setTimeout(() => { if (performance.now() >= eyesBusyUntil) dom.eyes.style.transform = ''; }, ms);
}
// Python follows the cursor (this window is click-through) and works out where the eyes go, but only while they're free:
// not when Lumi is busy, resting, hidden or still. It needs to know where the eyes are, in window pixels
let gazeSent = '';
function syncGaze() {
    if (!pageReady) return;
    const on = intensity !== 'off' && prefs.lumi_visible && !windowHidden && !document.body.classList.contains('resting') && dom.lumi.classList.contains('mood-idle')
        && !['sleeping', 'dreaming'].includes(dom.lumi.dataset.emotion);
    const r = dom.lumi.getBoundingClientRect(), scale = window.devicePixelRatio || 1;
    const args = on ? [true, Math.round((r.left + r.width / 2) * scale), Math.round((r.top + r.height / 2) * scale)] : [false];
    if (args.join() === gazeSent || !api()) return;
    gazeSent = args.join();
    if (!on) dom.eyes.style.transform = '';
    call('watch_gaze', ...args);
}
function glanceAtIsland() { lookBriefly(0, -3, 400); }
// Every 20-40 s of quiet (no pointer nearby), Lumi glances to one side; full intensity only
(function glance() {
    setTimeout(() => {
        if (intensity === 'full' && state === 'idle' && performance.now() - lastPointerMove > 5000) {
            lookBriefly(Math.random() < 0.5 ? -3 : 3, -0.5, 800);
        }
        glance();
    }, 20000 + Math.random() * 20000);
})();
// Pressing Lumi gives a little squash ("boop") before the chat opens
let lastCharacterTouch=-Infinity;
dom.lumiBody.addEventListener('pointerdown', () => {
    const woke=characterBehavior && characterBehavior.attention();
    if(woke) syncAmbient();
    else if(persona().startles && Date.now() >= gentleUntil && performance.now()-lastCharacterTouch>8000 && !lumiState.snapshot().activity) lumiState.react('surprised',true);
    lastCharacterTouch=performance.now();
    if (intensity === 'off') return;
    dom.lumiBody.classList.remove('boop');
    void dom.lumiBody.offsetWidth; // restart the animation
    dom.lumiBody.classList.add('boop');
    trackHitAreas(500);
    setTimeout(() => { dom.lumiBody.classList.remove('boop'); trackHitAreas(); }, 400);
});
function fmtMinutes(m) {
    const h = Math.floor(m / 60), r = m % 60;
    return h ? `${h} h${r ? ' ' + r + ' min' : ''}` : `${m} min`;
}

// Eyes follow the cursor while Lumi is idle
function lookToward(x, y) {
    const rect = dom.lumi.getBoundingClientRect();
    const anchorX = rect.left + rect.width / 2, anchorY = rect.top + rect.height / 2;
    const angle = Math.atan2(y - anchorY, x - anchorX);
    const dist = Math.min(3, Math.hypot(x - anchorX, y - anchorY) / 50);
    dom.eyes.style.transform = `translate(${Math.cos(angle) * dist}px, ${Math.sin(angle) * dist}px)`;
}
document.addEventListener('mousemove', (e) => {
    wake();
    if(characterBehavior && characterBehavior.attention()) syncAmbient();
    lastPointerMove = performance.now();
    if (lastPointerMove < eyesBusyUntil) return; // a glance is playing
    if (!dom.lumi.classList.contains('mood-idle')) return;
    lookToward(e.clientX, e.clientY);
});

// Blink every 4-9 s
(function blink() {
    setTimeout(() => {
        if(intensity !== 'off' && !windowHidden && !document.hidden && !['sleeping','dreaming'].includes(dom.lumi.dataset.emotion)) dom.lumi.classList.add('blink');
        setTimeout(() => { dom.lumi.classList.remove('blink'); blink(); }, 140);
    }, 4000 + Math.random() * 5000);
})();

// Hold still after two minutes without the mouse nearby, to save power
let restTimer = null, lastYawn = -Infinity;
// Breathing never needs to run without a pause: after three breaths with nothing going on Lumi holds still, and then
// takes one breath now and again. Each frame of it costs the whole see-through window a redraw
let lastAttention = 0, breathTimer = null;
const BREATHS_MS = 12000, BREATH_GAP_MS = 14000;
dom.lumiBody.addEventListener('animationiteration', e => {
    if (e.target !== dom.lumiBody || !e.animationName.startsWith('breathe') || performance.now() - lastAttention < BREATHS_MS) return;
    document.body.classList.add('still');
    clearTimeout(breathTimer);
    breathTimer = setTimeout(() => document.body.classList.remove('still'), BREATH_GAP_MS);
});
function wake() {
    lastAttention = performance.now();
    document.body.classList.remove('resting', 'still');
    clearTimeout(restTimer);
    if (gazeSent !== '' && gazeSent.startsWith('false')) syncGaze();
    restTimer = setTimeout(() => {
        const yawn = intensity === 'full' && performance.now() - lastYawn > 20 * 60000 && !lumiState.snapshot().activity;
        if (yawn) { lastYawn = performance.now(); lumiState.react('yawn'); }
        setTimeout(() => { document.body.classList.add('resting'); syncGaze(); }, yawn ? 1700 : 0);
    }, 120000);
}
wake();

// --- PREFERENCES ---
function applyPrefs(p) {
    prefs = Object.assign(prefs, p || {});
    intensity = resolveIntensity();
    const html = document.documentElement;
    // Off: no motion at all (Lumi still changes colour and face). An explicit Full/Subtle overrides Windows' setting.
    html.classList.toggle('motion-reduced', intensity === 'off');
    html.classList.toggle('motion-full', prefs.motion !== 'system' && intensity !== 'off');
    html.classList.toggle('motion-subtle', intensity === 'subtle');
    html.classList.toggle('lumi-float', intensity === 'full');
    if(characterRig) characterRig.show(lumiState.snapshot().shown || 'idle');
    document.body.classList.toggle('lumi-hidden', !prefs.lumi_visible);
    if (prefs.lumi_hex) document.documentElement.style.setProperty('--lumi', prefs.lumi_hex);
    setSkin(prefs.skin || 'classic');
    nameFixedText(petName());
    setAccessory(prefs.accessory || 'none');
    document.body.classList.toggle('in-pill', inPill());
    if (!inPill() && window.leavePill) leavePill();
    placeLumi();  // a flower or crown changes how far Lumi peeks out
    syncProps();
    syncPeek();
    syncGaze();
    if (window.renderDashTools) renderDashTools();
    if (state === 'idle') renderCompact();  // e.g. the focus-or-agent choice changed
    trackHitAreas(400);
}
function setAccessory(name) {
    const skin = dom.lumi.dataset.skin || 'classic', worn = `${name} ${skin}`;  // how it sits depends on the skin
    if (dom.lumi.dataset.accessory === worn) return;
    dom.lumi.dataset.accessory = worn;
    $('lumi-accessory').innerHTML = lumiAccessoryArt(name, skin);  // fixed art from lumi-bond.js
}

// --- WHO YOUR LUMI IS: personality and friendship (lumi-bond.js, bond.py) ---
const persona = () => LUMI_PERSONALITIES[prefs.personality] || LUMI_PERSONALITIES.playful;
const petName = () => prefs.pet_name || 'Lumi';
const pick = list => list[Math.floor(Math.random() * list.length)];
const say = (text, ms = 3200) => showBubble(text.replace(/\{name\}/g, petName()), ms);
// You played with Lumi: its personality picks the reaction (an unlocked move may come out), and the moment counts
function playWith(kind) {
    call('played');
    if (prefs.christmas) { lumiState.react('jingle'); return; }
    const p = persona(), move = LUMI_MOVE_FOR[kind];
    const choices = (prefs.bond_moves || []).includes(move) ? p[kind].concat(move) : p[kind];
    lumiState.react(pick(choices));
    if (kind === 'pet' && tourStep < 0 && state === 'idle' && Math.random() < p.lines.chance) say(pick(p.lines.pet), 2000);
}
// A new level: say so and show off what came with it. Waits while a guide, a card or a request is going on
function showBondUp(level) {
    if (tourStep >= 0 || currentRun || dom.card.classList.contains('visible') || windowHidden) { setTimeout(() => showBondUp(level), 15000); return; }
    const move = level.moves[level.moves.length - 1];
    lumiState.react('celebrate');
    if (move) lumiState.react(move);
    say(persona().lines.levelUp.replace('{level}', level.name) + (move ? ' I learned something new.' : ''), 6000);
}

// The skin lives in a data attribute: the mood replaces Lumi's class names, and this must survive that
function setSkin(name) {
    if (dom.lumi.dataset.skin === name) return;
    dom.lumi.dataset.skin = name;
    dom.skin.innerHTML = LUMI_SKIN_ART[name] || '';
    trackHitAreas(400);  // a skin can change the clickable shape (the star's is smaller)
}

// --- STATE ENGINE ---
function lumiTop(st) {
    if (peeking && st === 'idle') return peekTop();
    if (st === 'music' && !$('seek').hidden) return LUMI_TOP.music + 30;
    if (st === 'focus' && focusRunning) return LUMI_TOP.focus - 44;
    if (st === 'action') return dom.island.offsetTop + (dom.island.classList.contains('tall') ? 330 : 200) + 16;
    if (st === 'permission') return dom.island.offsetTop + 238 + 16;
    if (SIZED_PANELS.includes(st)) return dom.island.offsetTop + parseFloat(dom.island.style.height || 300) + 16;
    return LUMI_TOP[st] ?? 60;
}
// Where a card goes: under Lumi, or with Lumi in the pill, joined to the island (or just under an open panel)
function textTop() {
    if (!inPill()) return lumiTop(state) + 62;
    return state === 'idle' ? dom.island.offsetTop : lumiTop(state) - 8;
}
function placeLumi() {
    if (inPill() && window.placeInPill) { placeInPill(); return; }
    const top = lumiTop(state);
    dom.lumi.style.top = top + 'px';
    dom.bubble.style.top = (top + 60) + 'px';
    dom.card.style.top = textTop() + 'px';
}

function setIslandState(st) {
    const leaving = state;
    state = st;
    if (!SIZED_PANELS.includes(st)) dom.island.style.height = '';
    placeLumi();
    if (st === 'idle') renderCompact();
    else dom.island.className = st + (TEXT_PANELS.includes(st) ? '' : ' pywebview-drag-region');
    // Compact, the island itself is the button; expanded, it's a group holding the panel's own buttons
    const compact = st === 'idle';
    dom.island.setAttribute('role', compact ? 'button' : 'group');
    if (!statusActive && !compact) dom.island.setAttribute('aria-label', 'Lumi Island, ' + st);
    if ((st === 'controls') !== (leaving === 'controls')) call('watch_stats', st === 'controls');
    const expanded = EXPANDED.includes(st);
    if (expanded !== trackingPointer) { trackingPointer = expanded; call('track_pointer', expanded); }
    if (expanded !== EXPANDED.includes(leaving)) glanceAtIsland(); // a panel opened or closed
    syncAmbient();
    syncPeek();
}
let trackingPointer = false;

// The compact island shows the most important live thing: status > confirmation > an agent at work > focus/break > now playing
// While focus and an agent are both running, "focus" (the default) keeps the timer on the island with a small agent
// badge; "agent" keeps the agent's steps. An agent that just finished or failed always gets its moment first.
// Deadlines: whole days from today, in this PC's time
let deadlineList = [];
function daysLeft(day) {
    const [y, m, d] = day.split('-').map(Number), now = new Date();
    return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
}
const daysText = n => n < 0 ? 'overdue' : n === 0 ? 'today' : n === 1 ? 'tomorrow' : `${n} days`;
const nextDeadline = () => deadlineList.find(item => daysLeft(item.date) >= -7);  // week-old ones stop nagging
function setDeadlines(items) {
    deadlineList = items || [];
    if (state === 'idle') renderCompact();
    if (state === 'dashboard') renderDay();
    trackHitAreas(500);
}
setInterval(() => { if (state === 'idle' && deadlineList.length) renderCompact(); }, 60000);  // the day rolls over

function renderCompact() {
    let act = '';
    const agent = shownAgent();
    const timerFirst = focusRunning && prefs.island_priority !== 'agent' && agent && agent.status === 'running';
    if (statusActive) act = 'status';
    else if (notice) act = 'notice';
    else if (toast) act = toast.kind;
    else if (timerFirst) act = 'focus';
    else if (agent) act = 'agent';
    else if (focusRunning) act = 'focus';
    else if (stopwatchRunning()) act = 'stopwatch';
    else if (nextReminder() && minutesTo(nextReminder()) <= 15) act = 'next';
    else if (media.active && media.playing) act = 'media';
    else if (nextReminder()) act = 'next';
    else if (media.active) act = 'media';
    else if (nextDeadline()) act = 'due';  // only when nothing live needs the space
    const badge = act === 'focus' && !!agent && agent.status === 'running';
    dom.focusAgent.hidden = !badge;
    if (badge) dom.focusAgent.setAttribute('aria-label', `${agent.agent_name} is working: ${agent.current}. Open the Agents panel`);
    dom.island.className = 'idle' + (act ? ' act-' + act : '') + (act === 'focus' && focusKind === 'break' ? ' break' : '') + (badge ? ' with-agent' : '')
        + (act === 'status' && currentRun ? ' can-stop' : '') + (act === 'status' && liveVoice ? ' can-mute' : '') + (act === 'agent' && agent.status !== 'running' ? ' agent-' + (agent.status === 'done' ? 'done' : 'failed') : '')
        + (!act && notices.unread ? ' unread' : '') + ' pywebview-drag-region';
    if (act === 'stopwatch') tickStopwatch();
    if (act === 'next') renderNext();
    if (!act || ['media', 'due', 'next'].includes(act)) queueMicrotask(showWaitingNotice);
    if (act === 'agent') renderAgentPill(agent);
    if (act === 'due') {
        const next = nextDeadline();
        $('due-title').textContent = next.title;
        $('due-days').textContent = daysText(daysLeft(next.date));
        $('due-days').classList.toggle('soon', daysLeft(next.date) <= 1);
    }
    if (act === 'status') fitStatus();
    // What a screen reader hears, and what Enter will open
    else dom.island.setAttribute('aria-label', compactLabel(act));
    syncCompactWidth(act);
    if (inPill()) placeLumi();
    renderMini(act);
}
function compactLabel(act) {
    if (act === 'media') return `Now playing: ${media.title || 'music'}${media.artist ? ' by ' + media.artist : ''}. Press Enter for the player`;
    if (act === 'focus') return `${focusKind === 'break' ? 'Break' : 'Focus'}, ${dom.focusTime.textContent} left${dom.focusAgent.hidden ? '' : ', and an agent is working'}. Press Enter for the timer`;
    if (act === 'toast') return dom.toastText.textContent;
    if (act === 'battery') return `${$('bt-text').textContent}, ${power.level} percent`;
    if (act === 'next') return `${nextReminder().text}, ${inWords(nextReminder())}. Press Enter for your reminders`;
    if (act === 'notice') return `${notice.app}: ${notice.title}. Press Enter to see your notifications`;
    if (act === 'stopwatch') return 'Stopwatch running. Press Enter to open it';
    if (!act && notices.unread) return `Lumi Island, ${notices.unread} unread ${notices.unread === 1 ? 'notification' : 'notifications'}. Press Enter to open the dashboard`;
    if (act === 'agent') {
        const s = shownAgent();
        return `${s.status === 'running' ? s.agent_name + ': ' + s.current : dom.agentCurrent.textContent}. Press Enter to see its steps`;
    }
    if (act === 'due') return `Next deadline: ${nextDeadline().title}, ${daysText(daysLeft(nextDeadline().date))}. Press Enter to open the dashboard`;
    return 'Lumi Island. Press Enter to open the dashboard';
}

function showToast(text, kind = 'toast', ms = 1800) {
    clearTimeout(toastTimer);
    toast = { kind };
    if (kind === 'toast') dom.toastText.textContent = text;
    if (state === 'idle') renderCompact();
    toastTimer = setTimeout(() => { toast = null; if (state === 'idle') renderCompact(); }, ms);
}

function showVolume(v) {
    dom.volumeBar.style.width = v.level + '%';
    dom.volumeVal.textContent = v.muted ? 'Muted' : v.level;
    dom.volumeIcon.setAttribute('href', v.muted || v.level === 0 ? '#i-mute' : '#i-volume');
    showToast('', 'volume', 1200);
}

function renderMedia() {
    const m = media;
    syncProps();
    dom.mediaTitle.textContent = m.title || '';
    dom.mediaArt.style.backgroundImage = m.art ? `url("${m.art}")` : '';
    dom.mediaArt.firstElementChild.style.display = m.art ? 'none' : '';
    dom.mediaEq.classList.toggle('paused', !m.playing);
    dom.musicUi.classList.toggle('empty', !m.active);
    dom.trackTitle.textContent = m.active ? m.title : 'Nothing playing';
    dom.trackSub.textContent = m.active ? [m.artist, m.app].filter(Boolean).join(' · ') : 'Play something in any app';
    dom.albumArt.style.backgroundImage = m.art ? `url("${m.art}")` : '';
    dom.albumArt.classList.toggle('has-art', !!m.art);
    dom.albumArt.classList.toggle('paused', m.active && !m.playing);
    tintFromArt();
    renderSong();
    dom.playIcon.setAttribute('href', m.playing ? '#i-pause' : '#i-play');
    dom.btnPlay.setAttribute('aria-label', m.playing ? 'Pause' : 'Play');
    if (state === 'idle') renderCompact();
}

function renderStats(data) {
    // bat is null on machines without a battery
    const onAC = data.bat === null;
    dom.ramRing.style.setProperty('--v', data.ram / 100);
    dom.ramRing.classList.toggle('high', !!data.ram_high);
    dom.ramVal.textContent = data.ram + '%';
    dom.ramLabel.textContent = data.ram_high ? 'Memory high' : 'Memory';
    dom.batRing.style.setProperty('--v', (onAC ? 100 : data.bat) / 100);
    dom.batRing.classList.toggle('low', !onAC && !data.charging && data.bat <= 20);
    dom.batVal.textContent = onAC ? 'AC' : data.bat + '%';
    dom.batLabel.textContent = onAC ? 'Plugged in' : data.charging ? 'Charging' : data.left ? spanWords(data.left).trim() : 'Battery';
    dom.batLabel.parentElement.title = data.left ? `About ${spanWords(data.left).trim()} left` : '';
    dom.netVal.textContent = data.online === null ? 'Checking' : (data.online ? 'Online' : 'Offline');
    dom.netIcon.classList.toggle('online', data.online === true);
    dom.netIcon.classList.toggle('offline', data.online === false);
}

window.updateState = function(msg) {
    const data = msg.data || {};
    switch (msg.state) {
        // Python reports the cursor anywhere on screen (this window is click-through, so mousemove only fires over its shapes)
        case 'gaze': {
            if (performance.now() < eyesBusyUntil || !dom.lumi.classList.contains('mood-idle')) return;
            dom.eyes.style.transform = `translate(${data.x}px, ${data.y}px)`;
            return;
        }
        // Python reports whether the pointer is over the island or Lumi while a panel is open
        case 'pointer': overIsland = data.inside; overLumi = false; updatePointer(); return;
        case 'prefs': applyPrefs(data); showSnack(waitingSnack); return;
        case 'stats': if (state === 'controls') renderStats(data); return;
        case 'media': {
            const was = media;
            media = data;
            renderMedia();
            // Music starting gets a little nod; a new track, a glance up at the title
            if (data.active && data.playing && !(was.active && was.playing)) reactToContext('nod');
            else if (data.playing && was.title && data.title !== was.title) lookBriefly(0, -3, 600);
            syncAmbient();
            return;
        }
        case 'onboard': startOnboarding(); return;
        case 'guide': startGuide(data.id); return;
        // Lumi hops to the phone, or back; the prefs that hide or show it are sent alongside
        case 'hop': {
            dom.lumi.classList.remove('hop-away', 'hop-home');
            void dom.lumi.offsetWidth;
            dom.lumi.classList.add(data.away ? 'hop-away' : 'hop-home');
            setTimeout(() => dom.lumi.classList.remove('hop-away', 'hop-home'), 650);
            return;
        }
        case 'lumi_action': showToast(data.text); celebrate(); return; // older tools; receipts replace this
        case 'activity': onActivity(data); return;
        case 'chat_delta': onChatDelta(data); return;
        case 'note_added': onNoteAdded(data); return;
        case 'level': onLevel(data); return;
        case 'heard': showBubble('\u201C' + data.text + '\u201D', 0); dom.bubble.classList.add('heard'); return;
        case 'speech': onSpeech(data); return;
        case 'speech_stop': stopSpeech(); return;
        case 'shake': lumiState.react('dizzy'); return;  // you shook the island
        case 'visibility': windowHidden = !!data.hidden; document.body.classList.toggle('window-hidden', windowHidden); syncGaze(); if (!windowHidden) tickStopwatch(); return;  // hidden for a full-screen app or Hide 1 hour
        case 'preview': preview(data.name, data.label); return;
        // You've been away from the PC for 10 minutes (or just came back)
        case 'presence': {
            const wasAway = away;
            away = data.away;
            if (away && !wasAway) lumiState.react('yawn');  // a yawn, then off to sleep
            syncAmbient();
            if (wasAway && !away) {
                if (prefs.christmas) lumiState.react('brrr');  // it's cold out there; the welcome follows
                greet('Welcome back'); // a little stretch on waking
            }
            return;
        }
        case 'summary': showSummary(data); return;
        case 'bond_up': showBondUp(data); return;
        case 'snack': showSnack(data.snack); return;
        case 'reminder': showReminder(data); return;
        case 'upcoming': setUpcoming(data.items); return;
        case 'battery': showBattery(data); return;
        case 'notice': showNotice(data); return;
        case 'notice_summary': showNotice({ id: 0, app: 'While you were busy', title: `${data.count} ${data.count === 1 ? 'notification' : 'notifications'} came in`, body: '' }); return;
        case 'notices': setNotices(data); return;
        case 'clips_changed': if (state === 'clips') renderClips(data); return;
        case 'open_tool': openTool(data.name); return;
        case 'power': saver = !!data.saver; applyPrefs({}); return;
        case 'pc': onPc(data); return;
        // The focus timer ticks without taking over whatever panel is open
        case 'focus_tick': {
            const wasKind = focusRunning ? focusKind : null;
            focusRunning = true;
            focusKind = data.kind || 'focus';
            if (focusKind === 'break' && wasKind !== 'break') reactToContext('greet');  // a little stretch for the break
            dom.focusTime.textContent = dom.fpTime.textContent = data.timer;
            focusPaused = !!data.paused;
            dom.focusLabel.textContent = focusPaused ? 'Paused' : focusKind === 'break' ? 'Break' : 'Focus';
            focusShare = data.remaining / data.total;
            setPart($('focus-gauge'), focusShare);
            drawScale(data.total, data.remaining);
            focusEnd = focusEnds(data.remaining);
            $('focus-ui').classList.toggle('named', focusPaused || focusKind === 'break');
            if (state === 'dashboard') renderDashNow();
            syncFocusButton();
            if (state === 'focus') renderFocusPanel();
            if (state === 'idle') renderCompact();
            syncAmbient();
            return;
        }
        case 'focus_end':
            if (data.stopped && data.kind === 'focus') {  // stopped early: no guilt, just a word in character
                lumiState.react(persona().stoppedEarly);
                say(persona().lines.stoppedEarly);
            }
            focusRunning = false;
            focusPaused = false;
            if (data.today) focusInfo.today = data.today;
            if (data.today && focusInfo.week) focusInfo.week.at(-1).minutes = data.today.minutes;
            if (state === 'dashboard') renderDashNow();
            syncFocusButton();
            if (state === 'focus') renderFocusPanel();
            if (state === 'idle') renderCompact();
            syncAmbient();
            if (data.finished) offerNext(data);
            if (data.milestone) { celebrateMilestone(); showBubble(data.milestone, 5000); }
            return;
        case 'command': if (!permissionRequests.length) openCommandBar(data.pins || []); return;
        case 'agents': onAgents(data); return;
        case 'agents_panel': onAgents(data); if (!permissionRequests.length) openAgents(data); return;
        case 'permission_requests': onPermissionRequests(data.requests || []); return;
        case 'quick_selection': quickSelection(data); return;
        case 'quick_dictation': quickDictation(data); return;
        case 'quick_usage': quickUsage(data); return;
        case 'quick_meeting': quickMeeting(); return;
        case 'quick_mail': quickMail(); return;
        case 'quick_deadlines': quickDeadlines(data.items); return;
        case 'quick_quiz': quickQuiz(data); return;
        case 'deadlines': setDeadlines(data.items); return;
    }

    // Listening/thinking/speaking take over the compact island (you started them); other statuses never close a panel
    if (permissionRequests.length) return;
    const prevState = state;
    let st = msg.state;
    const statusShown = ['listening', 'thinking', 'speaking'].includes(data.status);
    if (statusShown && state !== 'chat') st = 'idle';
    else if (st === 'idle' && EXPANDED.includes(state) && data.status) st = state;
    statusActive = statusShown && st === 'idle';
    liveVoice = statusActive && !!data.live;
    if (liveVoice) showMuted(!!data.muted);
    if (statusActive && notice) endNotice();
    if (st === 'focus' && 'durations' in data) { focusInfo = data; focusMinutes = data.last_minutes || 25; }
    if (prevState === 'notes' && st !== 'notes') flushNote();  // leaving the note never drops what you just typed
    setIslandState(st);
    if (statusActive) dom.island.setAttribute('aria-label', `${petName()} is ${data.status}`);

    // Statuses from Python become Lumi's activity (or a reaction); the controller decides how that looks
    if (data.status === 'listening') {
        if (data.muted) setStatus('muted', 'i-micoff', 'Muted');
        else setStatus('listening', 'i-mic', 'Listening');
        lumiState.setActivity('listening');
        hideBubble();
    } else if (data.status === 'thinking') {
        setStatus('thinking', 'i-dots', 'Thinking');
        lumiState.setActivity('thinking');
    } else if (data.status === 'speaking') {
        setStatus('speaking', 'i-bars', 'Speaking');
        lumiState.setActivity('speaking');
        showBubble(data.text, 0);
    } else if (data.status === 'error') {
        lumiState.setActivity(null);
        lumiState.react('puzzled');
        if (currentRun) runErrorShown = true;
        // Something only Settings can fix gets a card with the button; anything else a short bubble
        if (data.action === 'settings') showSettingsCard(data.text, 'ai');
        else if (data.action === 'mic') showCard({ html: escapeHtml(data.text), primary: 'Choose microphone', secondary: 'Windows settings',
            onPrimary: () => call('open_settings', 'ai'), onSecondary: () => call('open_mic_settings') });
        else showBubble(data.text, 6000, true);
    } else if (data.status === 'notice') {
        lumiState.react('notice');
        showBubble(data.text, 12000);
    } else if (data.status === 'idle') {
        lumiState.setActivity(null);
        hideBubble();
    }

    if (st === 'music') renderSong();
    if (st === 'dashboard' && 'ram' in data) {
        upcoming = data.upcoming || upcoming;
        renderDay();
        if (data.today) focusInfo.today = data.today;
        renderDashNow();
    }
    if (st === 'music' && 'active' in data) { media = data; renderMedia(); }
    // Unsaved text (after a failed save) wins over the file when the note opens again
    if (st === 'notes' && typeof data.note === 'string' && document.activeElement !== dom.notesArea && !noteDirty) { dom.notesArea.value = data.note; savedNote = data.note; }
    if (st === 'notes') dom.notesUi.classList.toggle('empty', !dom.notesArea.value.trim());
    if (st === 'focus') renderFocusPanel();
    if (st === 'chat' && 'messages' in data) openChat(data.messages);

    if (EXPANDED.includes(st)) {
        if (st !== prevState) startGrace();
        scheduleCollapse(pointerInside ? 600 : 4000);
    } else clearTimeout(collapseTimer);
};

function setStatus(kind, icon, text) {
    dom.statusUi.className = 'content compact ' + kind;
    dom.statusIcon.setAttribute('href', '#' + icon);
    dom.statusText.textContent = text;
    fitStatus();
}
// The pill is as wide as its label needs (on one line; a very long one ends in "…"), plus the stop button
const measureCtx = document.createElement('canvas').getContext('2d');
function fitStatus() {
    const cs = getComputedStyle(dom.statusText);
    measureCtx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const label = Math.ceil(measureCtx.measureText(dom.statusText.textContent).width);
    const stop = (currentRun ? 30 : 0) + (liveVoice ? 30 : 0);  // the stop and mute buttons, each with the gap before it
    dom.island.style.setProperty('--status-w', Math.min(280, Math.max(140, 14 + 16 + 8 + label + stop + 14 + 4)) + 'px');
    if (state === 'idle' && dom.island.classList.contains('act-status')) syncCompactWidth('status');
}

function syncFocusButton() {
    const label = document.querySelector('#dash-tools .tool-focus span');
    if (label) label.textContent = focusRunning ? (focusKind === 'break' ? 'Break' : dom.focusTime.textContent) : 'Focus';
}

// --- FOCUS PANEL ---
function renderFocusPanel() {
    const t = focusInfo.today || { minutes: 0, sessions: 0 };
    $('fp-total').innerHTML = bigSpan(t.minutes);
    dom.fpToday.textContent = focusInfo.streak > 1 ? `today, ${focusInfo.streak} days in a row` : 'today';
    $('fp-kind').textContent = focusKind === 'break' ? 'Break' : 'Focus';
    dom.fpUi.classList.toggle('running', focusRunning);
    dom.fpUi.classList.toggle('on-break', focusRunning && focusKind === 'break');
    if (focusRunning) {
        $('fp-note').textContent = focusPaused ? 'Paused' : focusEnd;
        $('fp-pause-icon').setAttribute('href', focusPaused ? '#i-play' : '#i-pause');
        $('fp-pause').setAttribute('aria-label', focusPaused ? 'Resume' : 'Pause');
        $('fp-pause').title = focusPaused ? 'Resume' : 'Pause';
    }
    dom.fpTitle.textContent = focusRunning && focusKind === 'break' ? 'Break' : 'Focus';
    dom.fpChips.innerHTML = (focusInfo.durations || [15, 25, 45, 60]).map(m =>
        `<button type="button" role="radio" aria-checked="${m === focusMinutes}" tabindex="${m === focusMinutes ? 0 : -1}" data-min="${m}">${m}<small>min</small></button>`).join('');
    dom.fpStart.setAttribute('aria-label', `Start ${focusMinutes} minutes of focus`);
    dom.fpStart.title = `Start ${focusMinutes} min`;
    renderWeek();
}
dom.fpChips.addEventListener('click', e => {
    const b = e.target.closest('[data-min]');
    if (b) { focusMinutes = +b.dataset.min; renderFocusPanel(); }
});
dom.fpChips.addEventListener('keydown', e => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const list = focusInfo.durations || [15, 25, 45, 60];
    focusMinutes = list[(list.indexOf(focusMinutes) + step + list.length) % list.length];
    renderFocusPanel();
    dom.fpChips.querySelector('[aria-checked="true"]').focus();
});
dom.fpStart.addEventListener('click', () => { call('start_focus', focusMinutes); collapseSoon(); });
$('fp-break').addEventListener('click', () => { call('start_break', 5); collapseSoon(); });
$('fp-stop').addEventListener('click', () => call('stop_focus'));
$('fp-pause').addEventListener('click', () => call('toggle_focus_pause'));

// The dashboard leads with what's happening; the PC's figures are behind their own button
let focusPaused = false, focusEnd = '';
function renderDashNow() {
    const today = (focusInfo.today || {}).minutes || 0;
    $('dash-big').textContent = focusRunning ? dom.focusTime.textContent : '';
    if (!focusRunning) $('dash-big').innerHTML = bigSpan(today);
    $('dash-sub').textContent = focusRunning ? (focusPaused ? 'paused' : focusKind === 'break' ? 'left of your break' : 'left of your focus') : 'focused today';
    $('dash-now').classList.toggle('break', focusRunning && focusKind === 'break');
}

// When a session ends, offer the natural next step
function offerNext(data) {
    if (data.kind === 'break') {
        lumiState.react('notice');
        showCard({ html: "Break's over. Ready for another round?", primary: `Focus ${focusInfo.last_minutes || 25} min`, secondary: 'Not now',
                   onPrimary: () => call('start_focus', focusInfo.last_minutes || 25) });
    } else {
        const t = data.today || {};
        cardThen(() => showCard({ html: `Focus done · ${data.minutes} min. That's ${t.minutes || data.minutes} min today.<br>Take a 5-minute break?`,
                                  primary: 'Take a break', secondary: 'Not now', onPrimary: () => call('start_break', 5) }));
        // A milestone gets its own spin instead; one celebration at a time is enough
        if (!(data.milestone && prefs.celebrations)) celebrate();
    }
}

// --- WEEKLY SUMMARY ---
function showSummary(data) {
    // The weekly recap arrives by itself; it waits its turn rather than replace a card you haven't answered
    if (!data.asked && (dom.card.classList.contains('visible') || tourStep >= 0)) { setTimeout(() => showSummary(data), 30000); return; }
    lumiState.react('notice');
    const w = data.last_week || {}, now = data.this_week || {};
    let html;
    const hadFocus = w.sessions || w.minutes;
    if (hadFocus) {
        html = `Last week you focused for <b>${fmtMinutes(w.minutes)}</b> over ${w.sessions} ${w.sessions === 1 ? 'session' : 'sessions'} on ${w.days} ${w.days === 1 ? 'day' : 'days'}.`;
    } else {
        html = 'No focus sessions last week.';
    }
    if (now.minutes) html += ` This week so far: <b>${fmtMinutes(now.minutes)}</b>.`;
    else if (!hadFocus) html += ' Start one from the dashboard or with "focus 25" in the command bar.';
    if (w.streak > 1) html += ` Current streak: ${w.streak} days.`;
    showCard({ html, primary: hadFocus || now.minutes ? 'Nice' : 'OK', secondary: data.asked ? '' : 'Stop weekly recaps',
               onSecondary: () => call('stop_weekly_summaries') });
}

// --- CHAT ---
function renderMessages(messages) {
    dom.chatLog.replaceChildren();
    if (!messages.length) {
        dom.chatLog.innerHTML = '<div class="chat-empty">Ask me anything, or ask me to start a focus session, add to your note, or play the next song.</div>';
        return;
    }
    for (const m of messages) {
        const div = document.createElement('div');
        div.className = 'msg ' + (m.role === 'user' ? 'user' : 'lumi');
        setMessageText(div, m.text);
        dom.chatLog.appendChild(div);
    }
}
// Your words stay plain text; Lumi's answers get light formatting (lumi-markdown.js builds nodes, never HTML)
function setMessageText(div, text) {
    if (div.classList.contains('lumi') && !div.classList.contains('typing')) LumiMarkdown.render(div, text);
    else div.textContent = text;
}
function addMessage(cls, text) {
    dom.chatLog.querySelector('.chat-empty')?.remove();
    const div = document.createElement('div');
    div.className = 'msg ' + cls;
    setMessageText(div, text);
    dom.chatLog.appendChild(div);
    layoutChat();
    return div;
}
function layoutChat() {
    dom.chatLog.style.height = 'auto';
    const logH = Math.max(60, Math.min(260, dom.chatLog.scrollHeight));
    dom.chatLog.style.height = logH + 'px';
    dom.island.style.height = (10 + 26 + 8 + logH + 8 + 36 + 10) + 'px';
    if (state === 'chat') placeLumi();
    dom.chatLog.scrollTop = dom.chatLog.scrollHeight;
}
function openChat(messages) {
    hideCard();
    renderMessages(messages || []);
    layoutChat();
    setTimeout(() => dom.chatInput.focus(), 30);
    if (pendingQuestion) { const q = pendingQuestion; pendingQuestion = null; sendChat(q); }
}
function sendChat(text) {
    text = text.trim();
    if (!text || chatWaiting) return;
    addMessage('user', text);
    typingEl = addMessage('lumi typing', '•••');
    streamEl = null;
    chatWaiting = true;
    setSendButton(true);
    lumiState.setActivity('attentive');
    const token = ++chatToken;
    lastQuestion = text;
    const compliment = /\b(thanks?|thank you|cute|adorable|love (you|u)|good job|well done|you('re| are) (great|amazing|the best|awesome))\b/i.test(text);
    // A call that fails outright (the bridge itself) still ends the request, with Try again and your question kept
    call('ask', text).catch(e => { console.error('ask failed', e); return { error: "I couldn't reply.", action: 'retry' }; }).then(res => {
        if (token !== chatToken) return;  // you stopped this one
        if (typingEl) { typingEl.remove(); typingEl = null; }
        chatWaiting = false;
        setSendButton(false);
        lumiState.setActivity(null);
        if (res && res.cancelled) {
            // Stopped: keep whatever had arrived, marked as stopped
            if (streamEl) streamEl.classList.add('stopped');
            addMessage('note', 'Stopped');
        } else if (res && res.reply) {
            if (streamEl) setMessageText(streamEl, res.reply); else addMessage('lumi', res.reply);
            if (compliment) setTimeout(() => lumiState.react('shy'), 300);
        }
        else {
            addError((res && res.error) || "I couldn't reply.", (res && res.action) || 'retry', text);
            if (!runErrorShown) lumiState.react('puzzled');
            if (!dom.chatInput.value) dom.chatInput.value = text;  // your question is back in the box, to edit or resend
        }
        streamEl = null;
        layoutChat();
        if (state !== 'chat') return;
        dom.chatInput.focus();
    });
}
// An error in the chat, with its way out next to it
function addError(text, action, question = lastQuestion) {
    const div = addMessage('error', text);
    if (action !== 'settings' && action !== 'retry') return;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'msg-action';
    b.textContent = action === 'settings' ? 'Set up AI' : 'Try again';
    b.addEventListener('click', () => {
        if (action === 'settings') { call('open_settings', 'ai'); return; }
        b.disabled = true;
        if (dom.chatInput.value.trim() === question.trim()) dom.chatInput.value = '';  // it's being sent again
        sendChat(question);
    });
    div.appendChild(b);
    layoutChat();
}
// First run with no AI behind Lumi: offer once to set it up (Python only offers it once)
function offerAiSetup() {
    if (dom.card.classList.contains('visible') || tourStep >= 0 || state !== 'idle') { setTimeout(offerAiSetup, 20000); return; }
    lumiState.react('notice');
    showCard({
        html: 'I can chat once I have an AI to think with. It takes a minute: paste a free key, or use a model on this PC.',
        primary: 'Set up chat', secondary: 'Later',
        onPrimary: () => call('open_settings', 'ai')
    });
}
// A reminder that's due. Python repeats it every few seconds until it's answered, so when this isn't a good
// moment (a guide, a request, the command bar, the island hidden) it simply waits for the next time
function showReminder(r) {
    if (windowHidden || tourStep >= 0 || currentRun || state === 'command') return;
    if (reminderShowing === r.id && dom.card.classList.contains('visible')) return;
    if (reminderSeen !== r.id) lumiState.react('notice');
    showCard({
        html: escapeHtml(r.text) + (r.late ? '<br><small>This was due while you were busy or away.</small>' : ''),
        step: `Reminder · ${r.when}${r.more ? ` · ${r.more} more` : ''}`,
        primary: 'Done', secondary: 'Snooze 10 min',
        onPrimary: () => call('reminder_done', r.id),
        onSecondary: () => { call('reminder_snooze', r.id); showToast('Snoozed for 10 minutes'); }
    });
    reminderShowing = reminderSeen = r.id;
}
function showSettingsCard(text, page) {
    showCard({ html: escapeHtml(text), primary: page === 'ai' ? 'Set up AI' : 'Open Settings', secondary: 'Not now', onPrimary: () => call('open_settings', page) });
}

function setSendButton(working) {
    const b = dom.chatForm.querySelector('.chat-send');
    b.querySelector('use').setAttribute('href', working ? '#i-stop' : '#i-send');
    b.setAttribute('aria-label', working ? 'Stop' : 'Send');
    b.title = working ? 'Stop (Esc)' : '';
    b.classList.toggle('stop', working);
}
dom.chatForm.addEventListener('submit', e => {
    e.preventDefault();
    if (chatWaiting) { cancelRun(); return; }  // the button is "Stop" while Lumi works
    const text = dom.chatInput.value;
    dom.chatInput.value = '';
    sendChat(text);
});
$('chat-close').addEventListener('click', () => collapse());
// Click Lumi (not the mic) to chat
// Click Lumi to chat; double-click makes it giggle; press and hold squishes it, and it hops when you let go
let clickTimer = null, holdTimer = null, held = false;
dom.lumiBody.addEventListener('click', e => {
    if (held) { held = false; return; }
    if (e.detail >= 2) { clearTimeout(clickTimer); if (e.detail === 2) playWith('tickle'); return; }
    clickTimer = setTimeout(() => { if (state !== 'chat') call('open_chat'); }, 260);
});
dom.lumiBody.addEventListener('pointerdown', () => {
    clearTimeout(holdTimer);
    holdTimer = setTimeout(() => { held = true; dom.lumiBody.classList.add('squish'); trackHitAreas(500); }, 450);
});
function releaseHold() {
    clearTimeout(holdTimer);
    if (!dom.lumiBody.classList.contains('squish')) return;
    dom.lumiBody.classList.remove('squish');
    squishEndedAt = performance.now();
    setTimeout(trackHitAreas, 320);
    playWith('squish');
}
dom.lumiBody.addEventListener('pointerup', releaseHold);
dom.lumiBody.addEventListener('pointerleave', () => { releaseHold(); held = false; });
// Rub the pointer back and forth over Lumi to pet it; rest the pointer on it and it gets shy
let petLastX = null, petDir = 0, petTurns = [], petCooldown = 0, shyTimer = null, shyShown = false;
dom.lumi.addEventListener('mousemove', e => {
    const now = performance.now();
    clearTimeout(shyTimer);
    if (!shyShown) shyTimer = setTimeout(() => { shyShown = true; if (!lumiState.snapshot().activity) lumiState.react('shy'); }, persona().shyAfter);
    if (petLastX !== null && Math.abs(e.clientX - petLastX) >= 3) {
        const dir = Math.sign(e.clientX - petLastX);
        if (petDir && dir !== petDir) petTurns.push(now);
        petDir = dir;
    }
    petLastX = e.clientX;
    petTurns = petTurns.filter(t => now - t < 1000);
    if (petTurns.length >= 4 && now > petCooldown) { petCooldown = now + 3000; petTurns = []; playWith('pet'); }
});
dom.lumi.addEventListener('mouseleave', () => { clearTimeout(shyTimer); shyShown = false; petLastX = null; petDir = 0; petTurns = []; });

// --- TRY A REACTION (Settings): plays a reaction, a working state or a mood on Lumi for a few seconds ---
const PREVIEW_ACTIVITIES = ['listening', 'thinking', 'checking', 'working', 'replying', 'speaking', 'waiting'];
const PREVIEW_MOODS = ['dance', 'music', 'focus', 'break', 'sleepy', 'coding', 'shield', 'curious'];
const PREVIEW_PROPS = ['headphones', 'umbrella', 'mug'];
let previewTimer = null, previewLevels = null;
function preview(name, label) {
    if (currentRun) return;  // never over a real request
    endPreview();
    previewing = true;
    syncPeek();
    if (PREVIEW_PROPS.includes(name)) { previewProp = name; syncProps(); }
    else if (PREVIEW_MOODS.includes(name)) { previewAmbient = name; syncAmbient(); }
    else if (PREVIEW_ACTIVITIES.includes(name)) {
        lumiState.setActivity(name);
        if (name === 'listening' || name === 'speaking') {  // made-up levels, so the ring and mouth move as they would
            const kind = name === 'listening' ? 'mic' : 'voice';
            let t = 0;
            previewLevels = setInterval(() => onLevel({ kind, value: Math.round(Math.abs(Math.sin(++t * 0.7)) * 90) / 100 }), 90);
        }
    } else lumiState.react(name);
    if (state === 'idle') showToast(label || name, 'toast', 2600);
    previewTimer = setTimeout(endPreview, PREVIEW_PROPS.includes(name) || PREVIEW_MOODS.includes(name) || PREVIEW_ACTIVITIES.includes(name) ? 3500 : 2600);
}
function endPreview() {
    if (previewProp) { previewProp = null; syncProps(); }
    clearTimeout(previewTimer);
    if (!previewing) return;
    clearInterval(previewLevels);
    previewLevels = null;
    onLevel({ kind: 'mic', end: true });
    onLevel({ kind: 'voice', end: true });
    if (previewAmbient) { previewAmbient = null; syncAmbient(); }
    if (!currentRun) lumiState.setActivity(null);
    previewing = false;
    syncPeek();
}

// --- AGENTS: Claude Code and Codex, run from here or followed while you run them yourself (agents.py) ---
// Every step is a node: what you asked, each thing the agent does, and how it ended
const NODE_ICON = { prompt: 'i-send', think: 'i-dots', read: 'i-eye', edit: 'i-note', run: 'i-agent', search: 'i-search', web: 'i-globe',
                    tool: 'i-plug', agent: 'i-spin', plan: 'i-list', reply: 'i-dots', error: 'i-close' };
const SHOW_FINISHED_MS = 6000;  // a finished session stays in the compact island this long
const agentEnded = {};          // session id -> when this page saw it finish
let agentTab = null, agentPick = 'claude', agentCwd = '', choosingFolder = false, agentsReceived = 0;
// The Claude Code / Codex switch decides which agent the panel shows and which one a new task goes to. It follows
// the agent that's working until you choose one yourself while the panel is open.
let agentPickChosen = false;
const openNodes = new Set();   // answers you've opened to read in full (session id + node id)
let agentNewChat = false;
// An edit run in a folder you haven't OK'd yet waits for a yes: {key, folder, agent}; changing the task, folder,
// agent or permission clears it
let agentConfirm = null;
const confirmKey = text => `${agentPick}|${agentCwd}|${text}`;  // the question is only ever about an edit run
// Panels you've pinned stay open until you close them (Esc, the close button, or unpinning)
const pinned = new Set();
// Opening Explorer, the folder picker or the clipboard moves focus away for a moment; that isn't "clicking outside"
let blurGraceUntil = 0;
let shownNodes = '';      // "New chat" pressed: the next task starts a chat instead of replying to this one
// The chat a reply goes to: the one shown, if it was started here and has finished its answer
function replyTarget() {
    const s = selectedSession();
    return !agentNewChat && s && s.can_continue && s.agent === agentPick ? s : null;
}
const agentWorking = a => (agents.sessions || []).some(s => s.agent === a && s.status === 'running');
const agentSessions = a => (agents.sessions || []).filter(s => s.agent === a);
function followWorkingAgent() {
    if (agentPickChosen || agentWorking(agentPick)) return;
    const other = agentPick === 'claude' ? 'codex' : 'claude';
    if (agentWorking(other) && agents.available[other] !== false) { agentPick = other; agentTab = null; }
}

function onAgents(d) {
    const before = Object.fromEntries(agents.sessions.map(s => [s.id, s.status]));
    agents = Object.assign({ sessions: [], running: false, available: {} }, d);
    agentsReceived = performance.now();
    for (const s of agents.sessions) {
        if (!(s.id in before) && s.status === 'running') reactToContext('notice');  // a new session: Lumi looks up
        if (s.source === 'island' && before[s.id] !== 'running' && s.status === 'running') showBubble('On it.', 2200);
        // Finished or failed: say so for sessions you started here, and for ones you ran yourself that took a while
        // (a quick one-line session isn't worth interrupting for). Not while the Agents panel is already open.
        const longEnough = s.source === 'island' || (s.elapsed || 0) >= 20;
        if (longEnough && before[s.id] === 'running' && s.status !== 'running' && s.status !== 'stopped' && state !== 'agents') {
            const who = s.title ? `${s.agent_name}: “${s.title.length > 26 ? s.title.slice(0, 25) + '…' : s.title}”` : s.agent_name;
            call('agent_finished', s.agent_name, s.title || '', s.status === 'done', !windowHidden);  // kept in the notifications
            showBubble(s.status === 'done' ? `${who} is done. Have a look?` : `${who} hit a problem. The Agents panel says why.`, 7000, s.status !== 'done');
        }
        if (before[s.id] === 'running' && s.status !== 'running') {
            agentEnded[s.id] = performance.now();
            lumiState.react(s.status === 'done' ? 'success' : s.status === 'failed' ? 'puzzled' : 'nod');
            setTimeout(() => { if (state === 'idle') renderCompact(); }, SHOW_FINISHED_MS + 50);
        }
    }
    syncAmbient();
    if (state === 'idle') renderCompact();
    if (state === 'agents') { followWorkingAgent(); renderAgentsPanel(); }
}

function onPermissionRequests(requests) {
    const had = permissionRequests.length > 0;
    const shown = had && state === 'permission' ? permissionRequests[0].id : null;
    permissionRequests = requests;
    if (!requests.length) {
        if (had && state === 'permission') setIslandState('idle');
        return;
    }
    const item = requests[0];
    if (item.id === shown) {  // another request joined the queue: leave the card, and any answers ticked on it, alone
        $('permission-count').textContent = requests.length > 1 ? `${requests.length} requests waiting` : 'One request waiting';
        return;
    }
    const questions=item.questions || [];
    $('permission-allow').textContent=questions.length?'Send answers':'Allow once';
    $('permission-input').hidden=!!questions.length;
    const questionBox=$('permission-questions');questionBox.hidden=!questions.length;questionBox.replaceChildren();
    questions.forEach((question,index)=>{
        const field=document.createElement('fieldset'),legend=document.createElement('legend');
        field.dataset.question=question.question;legend.textContent=question.question;field.append(legend);
        for(const option of question.options){
            const label=document.createElement('label'),input=document.createElement('input'),text=document.createElement('span');
            input.type=question.multiSelect?'checkbox':'radio';input.name='permission-'+index;input.value=option.label;
            text.textContent=option.label+(option.description?' — '+option.description:'');label.append(input,text);field.append(label);
        }
        questionBox.append(field);
    });
    $('permission-count').textContent = requests.length > 1 ? `${requests.length} requests waiting` : 'One request waiting';
    $('permission-summary').textContent = `${item.tool} · ${item.cwd || 'Current folder'}`;
    $('permission-input').textContent = item.input;
    hideCard();
    clearTimeout(collapseTimer);
    setIslandState('permission');
    $('permission-deny').focus({ preventScroll: true });
    trackHitAreas(400);
}
for (const [button, decision] of [['permission-allow', 'allow'], ['permission-deny', 'deny']]) {
    $(button).addEventListener('click', () => {
        const item = permissionRequests[0];
        const answering=item && decision==='allow' && (item.questions || []).length;
        const answers={};if(answering)$('permission-questions').querySelectorAll('fieldset').forEach(field=>{answers[field.dataset.question]=[...field.querySelectorAll('input:checked')].map(input=>input.value);});
        if (item) call(answering?'answer_permission':'decide_permission', item.id, answering?answers:decision).then(result => {
            if (result && result.ok) onPermissionRequests(permissionRequests.filter(x => x.id !== item.id));
            else if(answering)$('permission-summary').textContent='Choose an answer for each question first.';
        });
    });
}
// The session the compact island shows: one at work, or one that just finished
function shownAgent() {
    const list = agents.sessions || [];
    return list.find(s => s.status === 'running')
        || list.find(s => agentEnded[s.id] && performance.now() - agentEnded[s.id] < SHOW_FINISHED_MS) || null;
}
const agentShort = s => s.agent === 'claude' ? 'Claude' : 'Codex';
const TAB_STATUS = { running: 'Working', done: 'Done', failed: 'Problem', stopped: 'Stopped' };
let shownDots = '';
function renderAgentPill(s) {
    dom.agentCurrent.textContent = s.status === 'running' ? (inPill() ? `${agentShort(s)} working` : `${agentShort(s)} · ${s.current}`)
        : s.status === 'done' ? `${s.agent_name} is done` : s.status === 'stopped' ? `${s.agent_name} stopped` : `${s.agent_name} hit a problem`;
    // Rebuilt only when the steps change: rebuilding on every update restarted the active dot's pulse before it showed
    const dots = s.nodes.filter(n => n.kind !== 'prompt').slice(-7).map(n => `<i class="${n.state}"></i>`).join('');
    if (dots !== shownDots) dom.agentDots.innerHTML = shownDots = dots;
}

function fmtElapsed(sec) { return sec < 60 ? `${sec}s` : `${Math.floor(sec / 60)}m ${String(sec % 60).padStart(2, '0')}s`; }
function selectedSession() {
    const list = agentSessions(agentPick);  // running ones come first
    return list.find(s => s.id === agentTab) || list[0] || null;
}
function renderAgentsPanel() {
    const list = agentSessions(agentPick);
    const s = selectedSession();
    dom.agTabs.innerHTML = list.length > 1 ? list.map(x => {
        const word = TAB_STATUS[x.status] || x.status;
        const icon = { running: 'i-spin', done: 'i-check', failed: 'i-close', stopped: 'i-stop' }[x.status] || 'i-dots';
        return `<button type="button" role="tab" class="ag-tab ${x.status}" data-tab="${escapeHtml(x.id)}" aria-selected="${x === s}" `
            + `aria-controls="ag-session" tabindex="${x === s ? 0 : -1}" title="${escapeHtml(word + ' · ' + (x.title || '') + (x.folder ? ' · ' + x.folder : ''))}" `
            + `aria-label="${escapeHtml((x.title || agentShort(x)) + ', ' + word)}"><svg class="icon" aria-hidden="true"><use href="#${icon}"/></svg>`
            + `<span>${escapeHtml(x.title || x.folder || agentShort(x))}</span></button>`;
    }).join('') : '';
    dom.agEmpty.style.display = s ? 'none' : '';
    const pickName = agentPick === 'claude' ? 'Claude Code' : 'Codex';
    dom.agEmpty.textContent = (agents.sessions || []).length
        ? `${pickName} has nothing going on right now. Give it a task below.`
        : 'Tell me a task for Claude Code or Codex. I keep an eye on the sessions you run yourself, too.';
    dom.agLumi.classList.toggle('reading', !!(s && s.status === 'running'));
    dom.agSession.style.display = s ? '' : 'none';
    if (s) {
        dom.agTitle.textContent = s.title || s.agent_name;
        dom.agTitle.title = s.title || '';
        // Tab to a long, cut-off title to read it in full; a title that fits isn't a Tab stop
        requestAnimationFrame(() => { dom.agTitle.tabIndex = dom.agTitle.scrollWidth > dom.agTitle.clientWidth + 1 ? 0 : -1; });
        renderAgentMeta(s);
        dom.agSession.classList.toggle('can-stop', s.source === 'island' && s.status === 'running');
        const atBottom = dom.agNodes.scrollHeight - dom.agNodes.scrollTop - dom.agNodes.clientHeight < 8;
        const nodesHtml = s.nodes.map(n => {
            const icon = n.kind === 'end' ? (n.state === 'done' ? 'i-check' : 'i-close') : NODE_ICON[n.kind] || 'i-dots';
            const key = s.id + '/' + n.id, open = !!n.text && openNodes.has(key);
            const cls = `ag-node ${n.state} kind-${n.kind}${n.text ? ' has-text' : ''}${open ? ' open' : ''}`;
            const label = n.text
                ? `<button type="button" class="ag-label ag-open" aria-expanded="${open}" title="${open ? 'Hide the full text' : 'Read it all'}">${escapeHtml(n.label)}</button>`
                : `<span class="ag-label">${escapeHtml(n.label)}</span>`;
            return `<li class="${cls}" data-node="${escapeHtml(key)}"><span class="ag-dot"><svg class="icon"><use href="#${icon}"/></svg></span>`
                + label + (n.count > 1 ? `<span class="ag-count">×${n.count}</span>` : '')
                + `<span class="ag-detail">${escapeHtml(n.detail || '')}</span>`
                + (open ? `<div class="ag-full">${escapeHtml(n.text)}</div>` : '') + '</li>';
        }).join('');
        // Rebuilt only when a step changes, so an answer you're reading keeps its place while updates arrive
        if (nodesHtml !== shownNodes) dom.agNodes.innerHTML = shownNodes = nodesHtml;
        // Which chat this is, and where the agent saved it
        dom.agChat.style.display = s.chat_id ? '' : 'none';
        dom.agChatId.textContent = s.chat_id ? `${s.agent_name} chat ${s.chat_id.slice(0, 8)}…` : '';
        dom.agChatId.title = s.chat_id ? `${s.agent_name} saved this chat as ${s.chat_id}` : '';
        if (atBottom) dom.agNodes.scrollTop = dom.agNodes.scrollHeight;  // follow the newest step, unless you scrolled up
    }
    // The form: which agent, what it may do, and where
    dom.agPick.querySelectorAll('[data-agent]').forEach(b => {
        const have = agents.available[b.dataset.agent] !== false;
        const working = agentWorking(b.dataset.agent);
        b.setAttribute('aria-checked', b.dataset.agent === agentPick);
        b.tabIndex = b.dataset.agent === agentPick ? 0 : -1;
        b.classList.toggle('working', working);
        b.disabled = !have;
        b.title = !have ? 'Not installed on this PC' : working ? 'Working now' : '';
    });
    // Replying continues the chat shown; "New chat" starts a fresh one in the folder below
    const target = replyTarget();
    const canReply = !!(s && s.can_continue && s.agent === agentPick);
    dom.agNew.style.display = canReply ? '' : 'none';
    dom.agNew.classList.toggle('on', agentNewChat && canReply);
    // A run you started here is working: Lumi runs one at a time, so the box waits. On that session it says so;
    // on another one it says which task is busy and offers to show it
    const busy = agents.own ? (agents.sessions || []).find(x => x.source === 'island' && x.status === 'running') : null;
    const busyHere = !!busy && !!s && busy.id === s.id;
    dom.agInput.disabled = !!busy;
    $('ag-run').disabled = !!busy;
    dom.agEdits.disabled = !!busy;
    dom.agEdits.hidden = !!busy && !busyHere;
    $('ag-busy-go').hidden = !busy || busyHere;
    dom.agInput.placeholder = busyHere ? `Waiting for ${busy.agent_name}…`
        : busy ? `${busy.agent_name} is busy with “${busy.title.length > 28 ? busy.title.slice(0, 27) + '…' : busy.title}”`
        : target ? 'Reply to this chat…' : 'What should it do?';
    const confirming = !!agentConfirm && agentConfirm.key === confirmKey(dom.agInput.value.trim());
    if (agentConfirm && !confirming) agentConfirm = null;
    dom.agConfirm.hidden = !confirming;
    if (confirming) {
        const t = dom.agConfirmText;
        t.textContent = `${pickName} will edit files in `;
        const b = document.createElement('b');
        b.textContent = agentConfirm.folder;
        t.append(b, '. Run it?');
    }
    $('ag-run').classList.toggle('confirm', confirming);
    dom.agFolderName.textContent = agentCwd ? agentCwd.split(/[\\/]/).filter(Boolean).pop() : 'Choose folder';
    dom.agFolder.title = agentCwd || 'Choose the folder the agent works in';
    dom.agFolder.classList.toggle('missing', !agentCwd);
    layoutAgents();
}
function renderAgentMeta(s) {
    const elapsed = s.elapsed + (s.status === 'running' ? Math.floor((performance.now() - agentsReceived) / 1000) : 0);
    const where = s.source === 'watched' ? 'your session' : `from ${petName()}`;
    dom.agSub.textContent = `${s.agent_name} · ${s.folder || where} · ${fmtElapsed(elapsed)}`;
}
function layoutAgents() {
    const s = selectedSession();
    const anyOpen = s && s.nodes.some(n => n.text && openNodes.has(s.id + '/' + n.id));
    const nodesH = s ? (anyOpen ? 216 : Math.min(216, s.nodes.length * 30)) : 0;
    dom.agNodes.style.height = nodesH + 'px';
    const body = (s ? 24 + 6 + nodesH + (s.chat_id ? 22 : 0) : 34) + (dom.agConfirm.hidden ? 0 : 44);  // the bar is always one line: 38 px and the form's 6 px gap
    dom.island.style.height = (10 + 26 + 8 + body + 8 + 26 + 6 + 36 + 10) + 'px';
    if (state === 'agents') placeLumi();
    trackHitAreas(400);
}
function openAgents(d) {
    if (tourStep >= 0 && !guideMoving) endTour(false);
    if (!guideMoving) hideCard();
    statusActive = false;
    const avail = agents.available || {};
    // Asked for by name ("codex <task>") wins; otherwise the agent at work, then the one you used last
    const working = (agents.sessions || []).find(s => s.status === 'running');
    agentPick = d.pick || (working && working.agent) || d.agent || 'claude';
    if (avail[agentPick] === false) agentPick = agentPick === 'claude' ? 'codex' : 'claude';
    agentPickChosen = !!d.pick;
    agentConfirm = null;
    agentCwd = d.cwd || '';
    agentTab = d.selected_session || null;
    dom.agInput.value = d.prompt || '';
    setIslandState('agents');
    renderAgentsPanel();
    startGrace();
    scheduleCollapse(pointerInside ? 600 : 4000);
    setTimeout(() => focusAgentInput(), 30);
}
// The elapsed time ticks while the panel is open
setInterval(() => { const s = state === 'agents' && selectedSession(); if (s && s.status === 'running') renderAgentMeta(s); }, 1000);

// The island is still growing when the field takes focus; don't let the browser scroll the panel sideways to show it
function focusAgentInput() { dom.agInput.focus({ preventScroll: true }); dom.island.scrollLeft = 0; }
function chooseFolder() {
    choosingFolder = true;
    clearTimeout(collapseTimer);
    return call('choose_folder').then(path => {
        choosingFolder = false;
        if (path) agentCwd = path;
        if (state === 'agents') { renderAgentsPanel(); focusAgentInput(); scheduleCollapse(pointerInside ? 600 : 4000); }
        return path;
    });
}
let agentSubmitting = false;  // Enter pressed twice starts one agent
// Enter runs read only, except while the edit question is up: then Enter answers it
$('ag-form').addEventListener('submit', e => {
    e.preventDefault();
    const confirming = !!agentConfirm && agentConfirm.key === confirmKey(dom.agInput.value.trim());
    sendAgent(confirming ? 'edit' : 'read');
});
dom.agEdits.addEventListener('click', () => sendAgent('edit'));
async function sendAgent(mode) {
    const text = dom.agInput.value.trim();
    if (!text) { focusAgentInput(); return; }
    if (agentSubmitting) return;
    agentSubmitting = true;
    try {
        const target = replyTarget();
        if (!target && !agentCwd && !(await chooseFolder())) return;
        const key = confirmKey(text);
        const yes = mode === 'edit' && !!agentConfirm && agentConfirm.key === key;
        const res = await call('run_agent', agentPick, text, agentCwd, mode, target ? target.id : null, yes);
        if (res && res.confirm) {
            const folder = (target ? target.folder : agentCwd.split(/[\\/]/).filter(Boolean).pop()) || 'this folder';
            agentConfirm = { key, folder };
            renderAgentsPanel();
            focusAgentInput();
            return;
        }
        if (res && res.error) { showBubble(res.error, 5000, true); return; }
        agentConfirm = null;
        dom.agInput.value = '';
        agentNewChat = false;
        renderAgentsPanel();  // the question goes away now, not when the next update arrives
        agentTab = target ? target.id : null;  // a reply stays in its chat; a new task shows the new session
    } finally {
        agentSubmitting = false;
    }
}
$('ag-stop').addEventListener('click', () => call('stop_agent'));
$('ag-close').addEventListener('click', () => collapse());
dom.agFolder.addEventListener('click', () => { agentConfirm = null; chooseFolder(); });
dom.agInput.addEventListener('input', () => { if (agentConfirm) renderAgentsPanel(); });  // a changed task asks again
$('ag-confirm-yes').addEventListener('click', () => sendAgent('edit'));
$('ag-busy-go').addEventListener('click', () => {
    const busy = (agents.sessions || []).find(x => x.source === 'island' && x.status === 'running');
    if (!busy) return;
    agentPick = busy.agent; agentTab = busy.id; agentPickChosen = true;
    renderAgentsPanel();
    dom.agTabs.querySelector('[aria-selected="true"]')?.focus({ preventScroll: true });
});
$('ag-confirm-no').addEventListener('click', () => { agentConfirm = null; renderAgentsPanel(); focusAgentInput(); });
// Pins
document.querySelectorAll('.panel-pin').forEach(b => b.addEventListener('click', () => {
    const panel = b.dataset.pin;
    pinned.has(panel) ? pinned.delete(panel) : pinned.add(panel);
    syncPins();
    if (!pinned.has(panel) && !pointerInside) scheduleCollapse(1500);
}));
function syncPins() {
    document.querySelectorAll('.panel-pin').forEach(b => {
        const on = pinned.has(b.dataset.pin);
        b.setAttribute('aria-pressed', on);
        b.title = on ? 'Stop keeping open' : 'Keep open';
    });
}
dom.agPick.addEventListener('click', e => {
    const b = e.target.closest('[data-agent]');
    if (b && !b.disabled) {
        pickAgent(b.dataset.agent);
    }
});
dom.agNodes.addEventListener('click', e => {
    if (e.target.closest('.ag-full')) return;  // selecting text in an open answer
    const li = e.target.closest('.ag-node.has-text');
    if (!li) return;
    const key = li.dataset.node;
    openNodes.has(key) ? openNodes.delete(key) : openNodes.add(key);
    const fromButton = !!e.target.closest('.ag-open');
    renderAgentsPanel();
    if (fromButton) dom.agNodes.querySelector(`[data-node="${CSS.escape(key)}"] .ag-open`)?.focus({ preventScroll: true });
    if (openNodes.has(key)) li.isConnected || dom.agNodes.querySelector(`[data-node="${CSS.escape(key)}"]`)?.scrollIntoView({ block: 'nearest' });
});
dom.agNew.addEventListener('click', () => { agentNewChat = !agentNewChat; renderAgentsPanel(); focusAgentInput(); });
$('ag-show-file').addEventListener('click', async () => {
    blurGraceUntil = performance.now() + 3000;
    const s = selectedSession();
    const res = s && await call('show_agent_chat', s.id);
    if (res && res.error) showBubble(res.error, 4000, true);
});
$('ag-copy-resume').addEventListener('click', async () => {
    blurGraceUntil = performance.now() + 3000;
    const s = selectedSession();
    const res = s && await call('copy_agent_resume', s.id);
    if (res && res.error) showBubble(res.error, 4000, true);
    else if (res) showBubble('Copied. Paste it in a terminal to carry on this chat there.', 3500);
});
dom.agTabs.addEventListener('click', e => {
    const b = e.target.closest('[data-tab]');
    if (b) { agentTab = b.dataset.tab; dom.agNodes.scrollTop = 1e6; renderAgentsPanel(); }
});
// Arrow keys move along a group (the tabs, the agent switch) and select as they go; Home and End jump to the ends
function arrowSelect(e, items, current, choose) {
    const keys = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    if (!(e.key in keys) && e.key !== 'Home' && e.key !== 'End') return;
    const usable = items.filter(b => !b.disabled);
    if (!usable.length) return;
    e.preventDefault();
    const i = Math.max(0, usable.indexOf(current));
    const next = e.key === 'Home' ? usable[0] : e.key === 'End' ? usable[usable.length - 1] : usable[(i + keys[e.key] + usable.length) % usable.length];
    choose(next);
}
dom.agTabs.addEventListener('keydown', e => {
    const tabs = [...dom.agTabs.querySelectorAll('[data-tab]')];
    arrowSelect(e, tabs, document.activeElement, b => {
        agentTab = b.dataset.tab; dom.agNodes.scrollTop = 1e6; renderAgentsPanel();
        dom.agTabs.querySelector(`[data-tab="${CSS.escape(agentTab)}"]`)?.focus({ preventScroll: true });
    });
});
function pickAgent(agent) {
    if (agents.available[agent] === false) return;
    if (agent !== agentPick) { agentPick = agent; agentTab = null; agentConfirm = null; dom.agNodes.scrollTop = 1e6; }
    agentPickChosen = true;
    renderAgentsPanel();
}
dom.agPick.addEventListener('keydown', e => {
    arrowSelect(e, [...dom.agPick.querySelectorAll('[data-agent]')], document.activeElement, b => {
        pickAgent(b.dataset.agent);
        dom.agPick.querySelector(`[data-agent="${b.dataset.agent}"]`).focus({ preventScroll: true });
    });
});
document.addEventListener('keydown', e => {
    if (state !== 'agents' || !e.ctrlKey || e.altKey || e.shiftKey || (e.key !== '1' && e.key !== '2')) return;
    e.preventDefault();
    pickAgent(e.key === '1' ? 'claude' : 'codex');
});

// --- COLLAPSING ---
// Panels close when the mouse leaves (or on Esc), never while you're pointing at them, typing, or waiting for Lumi.
// The command bar closes only on Esc, when you run something, or when you switch to another window.
let overIsland = false, overLumi = false;
let pointerInside = false;
// A newly opened panel can be smaller than the one before (dashboard -> focus), leaving the pointer outside it.
// It stays open until the pointer has been inside it once, or for 4 s.
let graceUntil = 0, pointerSeenInside = false;
function startGrace() { graceUntil = performance.now() + 4000; pointerSeenInside = false; }
function updatePointer() {
    pointerInside = overIsland || overLumi;
    syncPeek();  // the pointer coming near brings Lumi out
    if (window.syncPillNear) syncPillNear();  // or the mic, with Lumi in the pill
    if (pointerInside) pointerSeenInside = true;
    if (pointerInside) clearTimeout(collapseTimer); else scheduleCollapse(600);
}
// Stay open while typing or moving through the panel with the keyboard (not after a mere click)
function focusKeepsOpen() {
    const a = document.activeElement, field = [dom.chatInput, dom.agInput, $('rm-text')].includes(a);
    if (a === dom.notesArea || (field && a.value)) return true;
    return a !== dom.island && !field && dom.island.contains(a) && a.matches(':focus-visible');
}
// What keeps the open panel up: 'pin' until you close it, 'read' (an opened answer, or text you've selected in it)
// for 15 s after the pointer leaves, or nothing
function panelHold() {
    if (pinned.has(state)) return 'pin';
    if (state === 'agents') {
        const s = selectedSession();
        if (s && s.nodes.some(n => n.text && openNodes.has(s.id + '/' + n.id))) return 'read';
    }
    const sel = window.getSelection && window.getSelection();
    if ((state === 'agents' || state === 'notes' || state === 'chat') && sel && sel.toString().trim() && dom.island.contains(sel.anchorNode)) return 'read';
    return '';
}
function scheduleCollapse(delay) {
    clearTimeout(collapseTimer);
    if (state === 'permission' || state === 'action') return;  // these wait for you
    if (state === 'command' || (state === 'chat' && chatWaiting) || choosingFolder || tourStep >= 0) return;
    const hold = panelHold();
    if (hold === 'pin') return;
    if (hold === 'read') delay = Math.max(delay, 15000);
    if (!pointerSeenInside) delay = Math.max(delay, graceUntil - performance.now());
    collapseTimer = setTimeout(() => {
        if (pointerInside || focusKeepsOpen() || (state === 'chat' && chatWaiting) || panelHold() === 'pin') return;
        collapse();
    }, delay);
}
function collapse() {
    if (!EXPANDED.includes(state)) return;
    pinned.delete(state);  // a pin lasts while the panel is open
    syncPins();
    const wasCommand = state === 'command';
    if (dom.island.contains(document.activeElement)) document.activeElement.blur();
    window.updateState({ state: 'idle' });
    if (wasCommand) call('command_closed');
}
dom.island.addEventListener('mouseenter', () => { overIsland = true; updatePointer(); });
dom.island.addEventListener('mouseleave', () => { overIsland = false; updatePointer(); });
dom.lumi.addEventListener('mouseenter', () => { overLumi = true; updatePointer(); });
dom.lumi.addEventListener('mouseleave', () => { overLumi = false; updatePointer(); });
dom.notesArea.addEventListener('blur', () => { if (!pointerInside) scheduleCollapse(600); });
// Leaving the panel by keyboard closes it like leaving it with the mouse
dom.island.addEventListener('focusout', e => { if (!dom.island.contains(e.relatedTarget) && !pointerInside) scheduleCollapse(600); });
// Esc stops what Lumi is doing first; pressed again (or with nothing running) it closes things as before
document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (state === 'permission') { e.preventDefault(); $('permission-deny').click(); return; }
    if (state === 'action') { e.preventDefault(); closeAction(); return; }
    if (cancelRun()) { e.preventDefault(); return; }
    if (tourStep >= 0) endTour(false);
    hideCard();
    collapse();
});
window.addEventListener('blur', () => {
    if (state === 'command') { window.updateState({ state: 'idle' }); return; }
    if (panelHold() === 'read' && !choosingFolder && performance.now() > blurGraceUntil) collapse();
});

// --- ACTIONS ---
// Click (or Enter/Space on) the compact island: now playing opens the player, a running timer the focus panel,
// anything else the dashboard. Clicks that ended a drag are ignored.
function openFromCompact() {
    if (state !== 'idle') return;
    if (dom.island.classList.contains('act-notice')) { endNotice(); openTool('alerts'); }
    else if (dom.island.classList.contains('act-stopwatch')) openTool('stopwatch');
    else if (dom.island.classList.contains('act-next')) openTool('remind');
    else if (dom.island.classList.contains('act-agent')) call('open_agents');
    else if (dom.island.classList.contains('act-media')) call('open_music');
    else if (dom.island.classList.contains('act-focus')) call('open_focus');
    else call('open_dashboard');
}
let downX = 0, downY = 0;
dom.island.addEventListener('mousedown', e => { downX = e.screenX; downY = e.screenY; });
dom.island.addEventListener('click', e => {
    if (Math.hypot(e.screenX - downX, e.screenY - downY) > 5) return;
    if (e.target.closest('button, input, textarea, .chat-log')) return;
    openFromCompact();
});
dom.island.addEventListener('keydown', e => {
    if (e.target !== dom.island || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault();
    openFromCompact();
});

dom.mic.addEventListener('click', e => { e.stopPropagation(); call('start_listening'); });
dom.focusAgent.addEventListener('click', e => { e.stopPropagation(); call('open_agents'); });
document.querySelectorAll('[data-media]').forEach(b => b.addEventListener('click', () => call('media', b.dataset.media)));
$('menu-settings').addEventListener('click', () => { call('open_settings'); collapseSoon(); });
$('menu-tools').addEventListener('click',()=>{call('open_tools');collapseSoon();});
document.addEventListener('dragover',event=>event.preventDefault());
document.addEventListener('drop',async event=>{
    event.preventDefault();
    if(event.dataTransfer.files.length!==1){showToast('Drop one file onto Lumi at a time.');return;}
    const file=event.dataTransfer.files[0];
    if(file.size>10000000){showToast('Choose a file under 10 MB.');return;}
    const data=new Uint8Array(await file.arrayBuffer());let raw='';
    for(let i=0;i<data.length;i+=8192)raw+=String.fromCharCode(...data.subarray(i,i+8192));
    const encoded=btoa(raw);showAction({title:file.name,text:'Reading…'});
    const value=await quick('drop_file',file.name,encoded);if(value)quickFile(value,file.name,encoded);
});
$('menu-hide').addEventListener('click', () => { collapseSoon(); call('hide_for', 60); });
$('menu-quit').addEventListener('click', () => { flushNote(); call('quit'); });
// Guides: the command bar, listing every guide (type to narrow it down)
$('menu-guides').addEventListener('click', () => {
    collapseSoon();
    setTimeout(() => call('open_command_bar').then(() => setTimeout(() => {
        if (state !== 'command') return;
        dom.cmdInput.value = 'guide ';
        dom.cmdInput.dispatchEvent(new Event('input'));
    }, 350)), 300);
});
// After an action that's finished with the panel (starting focus, opening Settings), close it even under the mouse
function collapseSoon() { clearTimeout(collapseTimer); collapseTimer = setTimeout(collapse, 250); }

dom.notesArea.addEventListener('input', () => {
    dom.notesUi.classList.toggle('empty', !dom.notesArea.value.trim());
    noteDirty = true;
    clearTimeout(saveTimeout);
    saveTimeout = setTimeout(flushNote, 800);
});
// The note is saved a moment after you stop typing, and "Saved" shows only once Python says the file was written.
// A failed save keeps your text in the box and says so; the next keystroke (or leaving the panel) tries again.
let savedNote = null, noteDirty = false, saveMsgTimer = null;
$('notes-quiz').addEventListener('click', () => { flushNote(); call('start_quiz', dom.notesArea.value); });

function flushNote() {
    clearTimeout(saveTimeout);
    saveTimeout = null;
    if (!noteDirty) return;  // nothing typed since the last good save
    const text = dom.notesArea.value;
    noteDirty = false;
    call('save_note', text).then(res => {
        const ok = res && res.ok;
        if (ok) savedNote = text;
        else noteDirty = true;  // still unsaved: the next keystroke or leaving the panel tries again
        dom.saveMsg.textContent = ok ? 'Saved' : "Couldn't save";
        dom.saveMsg.classList.toggle('failed', !ok);
        dom.saveMsg.style.opacity = '1';
        clearTimeout(saveMsgTimer);
        if (ok) saveMsgTimer = setTimeout(() => dom.saveMsg.style.opacity = '0', 1000);
    }, () => { noteDirty = true; dom.saveMsg.textContent = "Couldn't save"; dom.saveMsg.classList.add('failed'); dom.saveMsg.style.opacity = '1'; });
}
// Lumi (or the command bar) added a line while the note is open: unsaved typing keeps the line too, so neither is lost
function onNoteAdded(d) {
    if (state !== 'notes') return;
    if (!noteDirty) dom.notesArea.value = d.note;
    else {
        const typed = dom.notesArea.value.replace(/\n+$/, '');
        dom.notesArea.value = (typed ? typed + '\n' : '') + d.line;
        clearTimeout(saveTimeout);
        saveTimeout = setTimeout(flushNote, 800);
    }
    savedNote = d.note;
    dom.notesUi.classList.toggle('empty', !dom.notesArea.value.trim());
}

// Removed manual drag logic to use Native Dragging
// Right-click opens the menu, except in a text field, where it must not swap the panel you're typing in
window.addEventListener('contextmenu', e => {
    e.preventDefault();
    if (state !== 'command' && state !== 'chat' && !e.target.closest('input, textarea')) call('open_menu');
});

// Scroll on the island changes the volume, with a level shown in the island
let lastWheel = 0;
dom.island.addEventListener('wheel', e => {
    if (!prefs.scroll_volume || state !== 'idle') return;
    e.preventDefault();
    const now = performance.now();
    if (now - lastWheel < 60) return; // touchpads send a flood of small wheel events
    lastWheel = now;
    call('scroll', e.deltaY).then(v => { if (v) showVolume(v); });
}, { passive: false });

// --- COMMAND BAR ---
let cmdItems = [];     // what Enter and the arrow keys move through (pins or results)
let cmdSelected = 0;
let cmdSeq = 0;

function openCommandBar(pins) {
    if (persona().startles) reactToContext('surprised');  // summoned out of nowhere
    if (tourStep >= 0 && !guideMoving) endTour(false);
    if (!guideMoving) hideCard();
    statusActive = false;
    dom.cmdInput.value = '';
    renderCommand({ pins, results: [] });
    syncCmdMic();
    setIslandState('command');
    setTimeout(() => dom.cmdInput.focus(), 30);
}

function glyph(name) { return `<svg class="icon"><use href="#i-${name}"/></svg>`; }
function iconFor(item) {
    if (item.icon) return `<img src="${item.icon}" alt="">`;
    if (item.glyph === 'lumi') return '<span class="glyph-lumi" aria-hidden="true"></span>';
    if (item.glyph) return glyph(item.glyph);
    return `<span class="glyph-tile">${escapeHtml((item.title || '?')[0].toUpperCase())}</span>`;
}

function renderCommand({ pins, results }) {
    cmdItems = results.length ? results : pins.map(p => ({ kind: 'app', id: p.id, title: p.name, icon: p.icon }));
    cmdSelected = 0;
    dom.cmdPins.innerHTML = results.length ? '' : pins.map((p, i) =>
        `<button class="cmd-pin" type="button" role="option" id="cmd-opt-${i}" data-index="${i}" tabindex="-1">${iconFor({ icon: p.icon, title: p.name })}<span class="ellipsis">${escapeHtml(p.name)}</span></button>`).join('');
    dom.cmdResults.innerHTML = results.map((r, i) =>
        `<li class="cmd-result" role="option" id="cmd-opt-${i}" data-index="${i}">${iconFor(r)}<span class="name ellipsis">${escapeHtml(r.title)}</span><span class="hint">${r.kind === 'app' ? 'Open' : r.kind === 'ask' ? 'Ask' : 'Run'} ↵</span></li>`).join('');
    highlightCommand();
    layoutCommand();
}

function layoutCommand() {
    const pinsH = dom.cmdPins.children.length ? 70 : 0;
    const rows = dom.cmdResults.children.length;
    const h = 8 + 40 + 6 + (pinsH ? pinsH + 6 : 0) + (rows ? rows * 42 + 6 : 0) + 20 + 10;
    dom.island.style.height = h + 'px';
    if (state === 'command') placeLumi();
}

function highlightCommand() {
    const nodes = [...dom.cmdPins.children, ...dom.cmdResults.children];
    nodes.forEach((n, i) => { n.classList.toggle('selected', i === cmdSelected); n.setAttribute('aria-selected', i === cmdSelected); });
    // Screen readers follow the highlight while the keyboard stays in the field
    dom.cmdInput.setAttribute('aria-controls', dom.cmdPins.children.length ? 'cmd-pins' : 'cmd-results');
    dom.cmdInput.setAttribute('aria-expanded', nodes.length > 0);
    if (nodes[cmdSelected]) dom.cmdInput.setAttribute('aria-activedescendant', nodes[cmdSelected].id);
    else dom.cmdInput.removeAttribute('aria-activedescendant');
}

function runCommand(item) {
    if (!item) return;
    if (item.kind === 'ask') {
        // Questions move straight into the chat panel; the keyboard stays with the island
        pendingQuestion = item.arg;
        call('open_chat');
        return;
    }
    call('run', item).then(confirmation => {
        if (confirmation) showToast(confirmation);
    });
    collapse();
}

// The bar's mic does what typing "talk" does. While Lumi is already busy with something, it stops that instead
function syncCmdMic() {
    const busy = !!currentRun, name = (busy ? 'Stop ' : 'Talk to ') + petName();
    $('cmd-mic').classList.toggle('stop', busy);
    $('cmd-mic-icon').setAttribute('href', busy ? '#i-stop' : '#i-mic');
    $('cmd-mic').title = name;
    $('cmd-mic').setAttribute('aria-label', name);
}
$('cmd-mic').addEventListener('mousedown', e => e.preventDefault());  // the keyboard stays in the field
$('cmd-mic').addEventListener('click', () => {
    if (currentRun || $('cmd-mic').classList.contains('stop')) { cancelRun(); syncCmdMic(); dom.cmdInput.focus(); }
    else runCommand({ kind: 'command', id: 'talk' });
});
dom.cmdInput.addEventListener('input', () => {
    const seq = ++cmdSeq;
    call('search', dom.cmdInput.value).then(res => { if (res && seq === cmdSeq && state === 'command') renderCommand(res); });
});
dom.cmdInput.addEventListener('keydown', e => {
    if (['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft'].includes(e.key)) {
        if (!cmdItems.length) return;
        const pinsMode = dom.cmdPins.children.length > 0;
        const forward = e.key === 'ArrowDown' || (pinsMode && e.key === 'ArrowRight');
        const back = e.key === 'ArrowUp' || (pinsMode && e.key === 'ArrowLeft');
        if (!forward && !back) return;
        e.preventDefault();
        cmdSelected = (cmdSelected + (forward ? 1 : -1) + cmdItems.length) % cmdItems.length;
        highlightCommand();
    } else if (e.key === 'Enter') {
        e.preventDefault();
        runCommand(cmdItems[cmdSelected]);
    }
});
[dom.cmdPins, dom.cmdResults].forEach(list => {
    list.addEventListener('mousemove', e => {
        const el = e.target.closest('[data-index]');
        if (el && +el.dataset.index !== cmdSelected) { cmdSelected = +el.dataset.index; highlightCommand(); }
    });
    list.addEventListener('mousedown', e => e.preventDefault()); // keep focus in the input
    list.addEventListener('click', e => {
        const el = e.target.closest('[data-index]');
        if (el) runCommand(cmdItems[+el.dataset.index]);
    });
});

// --- GUIDES (steps in lumi-guides.js): a short walk through each feature, found again any time under Guides ---
// tourStep is 0 or more while a guide is showing; the panels stay open for it, and other offers wait.
const GUIDES = Object.fromEntries((window.LUMI_GUIDES || []).map(g => [g.id, g]));
const GUIDE_OPEN = { dashboard: 'open_dashboard', notes: 'open_notes', music: 'open_music', focus: 'open_focus', chat: 'open_chat',
                     agents: 'open_agents', menu: 'open_menu', command: 'open_command_bar' };  // island-tools.js opens its own panels
let guideReturnFocus = null;
let tourStep = -1, guide = null, guideMoving = false, guidesInfo = { seen: [] }, onboardingPending = false;
// Plain text in, safe HTML out: [[Enter]] becomes a key cap and {hotkey} your shortcut
const guideHtml = text => escapeHtml(withName(text, petName()).replace(/\{name\}/g, petName()).replace(/\{hotkey\}/g, prefs.hotkey || 'Win+Alt+Space')).replace(/\[\[(.+?)\]\]/g, '<kbd>$1</kbd>');
function clearGuideMarks() {
    document.querySelectorAll('.guide-spot').forEach(el => el.classList.remove('guide-spot'));
    document.body.classList.remove('highlight-island', 'show-mic');
    if (window.syncPillNear) syncPillNear();
}
function startOnboarding() { onboardingPending = true; startGuide('start'); }
function startGuide(id) {
    const g = GUIDES[id];
    if (!g) return;
    if (tourStep >= 0) endTour(false);
    guide = { g, i: 0 };
    tourStep = 0;
    guideReturnFocus = document.activeElement;
    showGuideStep();
}
function showGuideStep() {
    const { g, i } = guide, step = g.steps[i], last = i === g.steps.length - 1;
    tourStep = i;
    clearGuideMarks();
    const show = () => {
        if (!guide || guide.g !== g || guide.i !== i) return;  // closed, or moved on, while the panel opened
        if (step.settings) call('open_settings', step.settings === true ? undefined : step.settings);
        if (step.react) lumiState.react(step.react, true);
        showCard({
            html: guideHtml(step.text), step: withName(g.steps.length > 1 ? `${g.title} · ${i + 1} of ${g.steps.length}` : g.title, petName()),
            primary: last ? 'Done' : 'Next', secondary: i > 0 ? 'Back' : 'Close',
            onPrimary: () => { if (last) endTour(true); else { guide.i++; showGuideStep(); } },
            onSecondary: () => { if (i > 0) { guide.i--; showGuideStep(); } else endTour(false); }
        });
        if (step.body) document.body.classList.add(step.body);
        if (window.syncPillNear) syncPillNear();
        const spot = step.spot && document.querySelector(step.spot);
        if (spot) spot.classList.add('guide-spot');
        dom.cardPrimary.focus({ preventScroll: true });  // Enter for Next, Tab to Back or Close
    };
    const want = step.panel || state;
    if (want === state) return show();
    // Open the panel this step is about, then explain it once it has grown
    hideCard();
    guideMoving = true;
    if (want === 'idle') window.updateState({ state: 'idle' }); else if (TOOL_PANELS.includes(want)) openTool(want); else call(GUIDE_OPEN[want]);
    setTimeout(() => { guideMoving = false; show(); }, 450);
}
function endTour(finished) {
    if (tourStep < 0) return;
    const g = guide && guide.g;
    tourStep = -1;
    guide = null;
    clearGuideMarks();
    hideCard();
    if (g && g.id === 'start') { onboardingPending = false; call('finish_onboarding'); }
    if (guideReturnFocus && guideReturnFocus.isConnected && guideReturnFocus !== document.body) guideReturnFocus.focus({ preventScroll: true });
    guideReturnFocus = null;
    if (g && finished) {
        call('mark_guide', g.id, 'seen').then(info => { if (info) guidesInfo = info; });
        showToast(g.id === 'start' ? "You're set" : 'Find this again under Guides');
    }
    if (EXPANDED.includes(state) && !pointerInside) scheduleCollapse(1500);
}
// --- HIT AREAS AND WINDOW HEIGHT ---
// The window background is see-through and click-through; Python paints these shapes
// (slightly inset, hidden behind the page) so only the island, Lumi, the mic and the card catch the mouse.
// It also reports how tall the content is, so the window can grow to fit it. Measured only while something moves.
// The paint can't keep up with an animation, so while Lumi moves it shrinks to what Lumi covers in every pose, as
// insets of Lumi's resting 60x50 box (island.css holds each movement back until that smaller paint is up).
// null: Lumi is still, so its whole body is painted. 'none': it spins right out of its box, so nothing is
let squishEndedAt = -Infinity;
const BIG_MOVES = ['hop', 'jolt', 'perk', 'nod', 'sigh', 'giggle', 'stretch', 'boop', 'character-startle', 'character-bounce', 'character-stretch', 'character-roll'];
function lumiCovered() {
    const names = dom.lumiBody.getAnimations().map(a => a.animationName).filter(n => n && !n.startsWith('breathe'));
    // Squished, or still springing back from it
    const squished = dom.lumiBody.classList.contains('squish') || performance.now() - squishEndedAt < 300;
    if (names.includes('spin-hop')) return 'none';
    const star = dom.lumi.dataset.skin === 'star';
    if (squished || names.some(n => BIG_MOVES.includes(n))) return star ? { x: 15, top: 15, bottom: 13 } : { x: 12, top: 13, bottom: 7 };
    if (names.length) return star ? { x: 14, top: 14, bottom: 13 } : { x: 8, top: 8, bottom: 6 };  // gentle, ongoing ones
    return null;
}
const hitTargets = [
    { el: dom.island, inset: 2 },
    // The painted area must stay inside what's drawn, or it shows as a dark patch: the star needs a smaller oval
    { el: dom.lumiBody, inset: () => (dom.lumi.dataset.skin === 'star' ? 13 : 4), ellipse: true, moving: lumiCovered },
    { el: dom.mic, inset: 1, ellipse: true },
    // The second activity: painted once it has arrived, never while it slides or grows
    { el: $('island-mini'), inset: 2, ellipse: true, moving: () => $('island-mini').classList.contains('shown') && !$('island-mini').getAnimations().length ? null : 'none' },
    // A closing card stays on screen a moment longer than this paint (island.css), so the paint never shows by itself;
    // a card getting shorter does the same (showCard)
    { el: dom.card, inset: 2, shown: () => dom.card.classList.contains('visible') && performance.now() > cardDrawnAt, height: () => cardShrinkingTo }
];
let lastHitAreas = '', hitSeq = 0;

function contentBottom() {
    let bottom = transitionHitBounds(dom.island).bottom;
    if (prefs.lumi_visible && !inPill()) bottom = Math.max(bottom, transitionHitBounds(dom.lumi).bottom + 22);
    if (dom.bubble.classList.contains('visible')) bottom = Math.max(bottom, dom.bubble.getBoundingClientRect().bottom);
    // While a closed card is still on screen, the window mustn't shrink and cut it off
    if (getComputedStyle(dom.card).display !== 'none') bottom = Math.max(bottom, dom.card.getBoundingClientRect().bottom);
    return Math.ceil(bottom);
}

function reportHitAreas(painted) {
    const a = api();
    if (!a || !a.set_hit_areas) return false;
    const shapes = [];
    for (const t of hitTargets) {
        if (t.shown && !t.shown()) continue;
        if (inPill() && (t.el === dom.lumiBody || t.el === dom.mic)) continue;  // the island is painted behind Lumi
        const covered = t.moving ? t.moving() : null;
        if (covered === 'none') continue;
        const style = getComputedStyle(t.el);
        let r = t.el.getBoundingClientRect(), inset = typeof t.inset === 'function' ? t.inset() : t.inset;
        let conservative=false;
        if(t.el===dom.island) {
            const bounds=transitionHitBounds(dom.island);
            const held=bounds.changing && window.pillHeld ? pillHeld() : 0;
            if(held) { r=new DOMRect(r.left,r.top,held,r.height);conservative=true; }
            else if(bounds.changing) { const b=bounds.inner;r=new DOMRect(b.x,b.y,b.w,b.h);conservative=true; }
        }
        // A moving Lumi may have no common area at its old and new position. Leave its
        // hit paint out until it arrives instead of chasing it with a native bitmap.
        if(t.el===dom.lumiBody && transitionHitBounds(dom.lumi).changing) continue;
        if (covered) {  // measured from Lumi's box, which the movement doesn't shift
            const box = dom.lumi.getBoundingClientRect();
            r = new DOMRect(box.left + covered.x, box.top + covered.top, box.width - 2 * covered.x, box.height - covered.top - covered.bottom);
            inset = 0;
        }
        const height = t.height ? t.height() : null;  // a card about to get shorter
        if (height) r = new DOMRect(r.x, r.y, r.width, height);
        if (style.opacity === '0' || style.display === 'none' || r.width <= 2 * inset || r.height <= 2 * inset) continue;
        shapes.push({
            x: Math.round(r.left + inset), y: Math.round(r.top + inset),
            w: Math.round(r.width - 2 * inset), h: Math.round(r.height - 2 * inset),
            ellipse: !!t.ellipse,
            radius: Math.round(Math.max(0, (conservative ? Math.min(r.width,r.height)/2 : Math.min(parseFloat(style.borderTopLeftRadius) || 0, r.height / 2)) - inset))
        });
    }
    const bottom = contentBottom();
    const json = JSON.stringify(shapes) + bottom;
    if (json !== lastHitAreas) {
        lastHitAreas = json;
        a.set_hit_areas(shapes, window.innerWidth, bottom, ++hitSeq, !!painted).then(ok => { if (painted) painted(); if (!ok) { lastHitAreas = ''; setTimeout(trackHitAreas, 300); } });
    } else if (painted) painted();
    return true;
}
// Getting smaller, the island holds still until the click area painted behind it (window.py) has shrunk, a few hundredths
// of a second. Otherwise that paint shows around it as a dark block
function holdShrink() {
    const moving = [dom.island, dom.lumi].flatMap(el => el.getAnimations()).filter(a => /^(width|height|left|top|border-.*radius)$/.test(a.transitionProperty));
    if (!moving.length) return;
    let held = true;
    const go = () => { if (!held) return; held = false; for (const a of moving) if (a.playState === 'paused') a.play(); };
    for (const a of moving) a.pause();
    setTimeout(go, 350);  // never stuck, whatever happens to the paint
    if (!reportHitAreas(() => requestAnimationFrame(go))) go();
}

let hitLoop = null, loopUntil = 0, runningTransitions = 0, lastTransitionEvent = 0;
function trackHitAreas(ms = 150) {
    loopUntil = Math.max(loopUntil, performance.now() + ms);
    if (hitLoop) return;
    const step = () => {
        if (!reportHitAreas()) { hitLoop = null; setTimeout(trackHitAreas, 300); return; }
        const now = performance.now();
        // A transition that never reports its end must not keep the loop alive for ever
        if (now - lastTransitionEvent > 2000) runningTransitions = 0;
        hitLoop = (now < loopUntil || runningTransitions > 0) ? requestAnimationFrame(step) : null;
    };
    hitLoop = requestAnimationFrame(step);
}
for (const type of ['animationstart', 'animationend', 'animationcancel']) dom.lumiBody.addEventListener(type, () => trackHitAreas());
document.addEventListener('transitionrun', () => { runningTransitions++; lastTransitionEvent = performance.now(); trackHitAreas(); }, true);
const transitionDone = () => { runningTransitions = Math.max(0, runningTransitions - 1); lastTransitionEvent = performance.now(); trackHitAreas(100); };
document.addEventListener('transitionend', transitionDone, true);
document.addEventListener('transitioncancel', transitionDone, true);
window.addEventListener('resize', () => { lastHitAreas = ''; trackHitAreas(); });

// --- STARTUP ---
function init() {
    call('init').then(info => {
        if (!info) return;
        saver = !!info.saver;
        applyPrefs(info.prefs);
        setNotices(info.notices);
        if (info.media) { media = info.media; renderMedia(); }
        setDeadlines(info.deadlines);
        setUpcoming(info.upcoming);
        showSnack(info.snack);
        if (info.agents) onAgents(info.agents);
        if (info.permission_requests) onPermissionRequests(info.permission_requests);
        if (info.hotkey_error) showSettingsCard(info.hotkey_error);
        if (info.guides) guidesInfo = info.guides;
        if (info.onboarding) { onboardingPending = true; setTimeout(startOnboarding, 1200); }
        else if (info.greeting) setTimeout(() => greet(info.greeting), 800);
        if (info.offer_ai) setTimeout(offerAiSetup, 9000);  // after the tour; it waits if the tour or another card is up
        if (info.bond_up) setTimeout(() => showBondUp(info.bond_up), 4000);
    });
    call('activity_snapshot').then(e => { if (e) { currentRun = e.run; lastSeq = e.seq - 1; onActivity(e); } });
    // Follow Windows if its reduced-motion setting changes while Lumi is running
    reducedMotionQuery.addEventListener('change', () => applyPrefs({}));
    lastHitAreas = '';
    trackHitAreas();
}
pageReady = true;
if (api() && api().init) init();
else window.addEventListener('pywebviewready', init);
trackHitAreas();
