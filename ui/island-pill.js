/* Lumi in the pill (Settings: "Where Lumi sits"): one face, inside the island instead of hanging under it.
   The island makes room on its left for Lumi, and shows the mic when your pointer comes near. island.js asks inPill();
   the look is in island-pill.css. Loaded after island-live.js. */
const PILL_QUIET = 44, PILL_LEFT = 30;      // the island with only Lumi in it; the extra room beside anything else
const PILL_WITH_MIC = ['focus', 'stopwatch', 'next', 'media', 'agent', 'due'];
const PILL_SEAT = { chat: 460, agents: 480, permission: 480 };  // panels with a place for Lumi in their header, and their width
let pillNear = false, pillFarTimer = null, pillHeldUntil = 0, pillHeldWidth = 0, pillWasOpen = false, pillClosedAt = -1000, pillClosingTimer = null;

// Which buttons show, and how wide that makes the compact island
function pillShape(act, plain, { near = false, unread = false, agentRunning = true } = {}) {
    const width = act === '' ? PILL_QUIET + (unread ? 14 : 0) : act === 'agent' ? (agentRunning ? 160 : 250) : plain + PILL_LEFT;
    const more = near && act === '', mic = more || (near && PILL_WITH_MIC.includes(act));
    const extra = more ? 68 : mic ? 32 : 0;
    return { width, extra, mic, more };
}
function sizePill(act, plain) {
    const agent = act === 'agent' ? shownAgent() : null;
    const shape = inPill() ? pillShape(act, plain, { near: pillNear, unread: notices.unread > 0, agentRunning: !agent || agent.status === 'running' })
        : { width: plain, extra: 0, mic: false, more: false };
    pillHeldWidth = shape.width - 4;  // the spring dips a little under the final width
    $('pill-mic').hidden = !shape.mic;
    $('pill-more').hidden = !shape.more;
    document.body.style.setProperty('--tools', shape.extra + 'px');
    document.body.style.setProperty('--shift', shape.extra / 2 + 'px');  // it grows to the right only, so Lumi stays under the pointer
    if (inPill()) setTimeout(syncGaze, 600);
    return shape.width + shape.extra;
}

// The buttons come at once, and leave a moment after the pointer does
function syncPillNear() {
    if (!inPill()) { pillNear = false; return; }
    const focused = dom.island.matches(':focus-visible') || !!dom.island.querySelector('#pill-tools :focus-visible');
    const near = overIsland || overLumi || focused || document.body.classList.contains('show-mic');
    clearTimeout(pillFarTimer);
    if (near === pillNear) return;
    const change = () => {
        pillNear = near;
        // Not while a panel is closing: the left edge moves then, and the paint would show beside it as a dark block
        pillHeldUntil = state === 'idle' && performance.now() - pillClosedAt > 500 ? performance.now() + 700 : 0;
        if (state === 'idle') renderCompact();
        trackHitAreas(700);
    };
    if (near) change(); else pillFarTimer = setTimeout(change, 250);
}
// While the buttons slide, the clickable area is the part that doesn't move. Otherwise the pointer would fall through
// it, the buttons would leave, and it would all start again
function pillHeld() { return inPill() && state === 'idle' && performance.now() < pillHeldUntil ? pillHeldWidth : 0; }

function placeInPill() {
    const open = state !== 'idle', seat = PILL_SEAT[state];
    if (open) pillHeldUntil = 0;
    else if (pillWasOpen) {
        pillClosedAt = performance.now();
        document.body.classList.add('pill-closing');  // the pill's own text waits until Lumi is back in place
        clearTimeout(pillClosingTimer);
        pillClosingTimer = setTimeout(() => document.body.classList.remove('pill-closing'), 480);
    }
    pillWasOpen = open;
    document.body.classList.toggle('pill-open', open);
    document.body.classList.toggle('pill-seated', !!seat);
    const tall = !open && dom.island.classList.contains('act-notice');
    dom.lumi.style.top = (open ? 21 : tall ? 21.5 : 15.5) + 'px';
    dom.lumi.style.left = seat ? `calc(50% - ${seat / 2 - 16}px)` : open ? '' : 'calc(50% + var(--shift, 0px) - var(--w, 44px) / 2 + 7px)';
    dom.bubble.style.top = dom.card.style.top = textTop() + 'px';
}
function leavePill() {
    document.body.classList.remove('pill-open', 'pill-seated');
    dom.lumi.style.left = '';
}

$('pill-mic').addEventListener('click', e => { e.stopPropagation(); call('start_listening'); });
$('pill-more').addEventListener('click', e => { e.stopPropagation(); call('open_dashboard'); });
dom.island.addEventListener('focusin', syncPillNear);
dom.island.addEventListener('focusout', () => setTimeout(syncPillNear));
