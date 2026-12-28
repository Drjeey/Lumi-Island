/* Snacks after focus sessions, and a once-a-day "how's it going?". Both optional, both stay on this PC, and
   neither ever nags: Lumi never gets hungry, and nothing is lost by ignoring either. Loaded after island.js. */
const SNACKS = {  // our own drawings
    strawberry: { name: 'strawberry', react: 'happy', thanks: 'Mmm, strawberry!',
        art: '<path fill="#FF5A5F" d="M10 18C5 15 2 11 3 8c1-3 4-3 7-2 3-1 6-1 7 2 1 3-2 7-7 10z"/><path fill="#34C77B" d="M10 7 6 4l3 0 1-2 1 2 3 0z"/><g fill="#FFE3A3"><circle cx="7" cy="10" r=".8"/><circle cx="12" cy="10" r=".8"/><circle cx="10" cy="13" r=".8"/></g>' },
    cake: { name: 'cake', react: 'love', thanks: 'Cake! You spoil me.',
        art: '<path fill="#F4C28B" d="M3 10h14v7H3z"/><path fill="#FFB3C7" d="M3 8h14v3q-1.7 2-3.5 0-1.7 2-3.5 0-1.8 2-3.5 0-1.8 2-3.5 0z"/><circle fill="#FF5A5F" cx="10" cy="6" r="2"/><path stroke="#34C77B" stroke-width="1" fill="none" d="M10 4q1-2 3-2"/>' }
};
const snackButton = $('snack-btn');
let waitingSnack = '';

function showSnack(name) {
    waitingSnack = SNACKS[name] ? name : '';
    const shown = !!waitingSnack && prefs.snacks !== false;
    snackButton.hidden = !shown;
    if (shown) {
        $('snack-art').innerHTML = SNACKS[waitingSnack].art;  // fixed art from above
        snackButton.title = `Give Lumi the ${SNACKS[waitingSnack].name}`;
        snackButton.setAttribute('aria-label', snackButton.title);
    }
    trackHitAreas(400);
}

async function feedLumi() {
    const eaten = await call('feed');
    showSnack('');
    if (!SNACKS[eaten]) return;
    lumiState.react(SNACKS[eaten].react, true);
    if (!dom.card.classList.contains('visible')) say(SNACKS[eaten].thanks, 2500);
}

// Click it, or drag it onto Lumi
let snackDrag = null, snackDragged = false;
snackButton.addEventListener('pointerdown', e => {
    snackDrag = { x: e.clientX, y: e.clientY };
    snackDragged = false;
    snackButton.setPointerCapture(e.pointerId);
});
snackButton.addEventListener('pointermove', e => {
    if (!snackDrag) return;
    const zoom = inPill() ? 2 : 1;  // Lumi, and what it holds, is drawn at half size there
    const x = (e.clientX - snackDrag.x) * zoom, y = (e.clientY - snackDrag.y) * zoom;
    if (Math.hypot(x, y) > 5) snackDragged = true;
    if (snackDragged) snackButton.style.translate = `${x}px ${y}px`;
});
function dropSnack(e) {
    if (!snackDrag) return;
    snackDrag = null;
    snackButton.style.translate = '';
    if (!snackDragged) return;  // a plain click: the click handler feeds
    const r = dom.lumiBody.getBoundingClientRect();
    if (e.type === 'pointerup' && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) feedLumi();
}
snackButton.addEventListener('pointerup', dropSnack);
snackButton.addEventListener('pointercancel', dropSnack);
snackButton.addEventListener('click', e => { e.stopPropagation(); if (!snackDragged) feedLumi(); snackDragged = false; });
hitTargets.push({ el: snackButton, inset: 1, ellipse: true, shown: () => !snackButton.hidden });

// --- DAILY CHECK-IN: asked in a quiet moment, once a day. Only the date it was asked is kept, never the answer ---
const MOODS = [
    { face: '🙂', label: 'Good', react: 'happy', reply: "Love that. Let's make it a good one." },
    { face: '😐', label: 'Okay', react: 'nod', reply: "Okay is fine. I'm right here." },
    { face: '🙁', label: 'Rough', react: 'shy', reply: "I'm sorry. We'll take it gently today.", gentle: true }
];

function quietEnoughToAsk() {
    return prefs.checkin !== false && prefs.lumi_visible && state === 'idle' && !windowHidden && !away && !statusActive
        && !focusRunning && !currentRun && tourStep < 0 && !onboardingPending && !pc.password && !permissionRequests.length
        && !dom.card.classList.contains('visible') && !dom.bubble.classList.contains('visible');
}

async function maybeCheckIn() {
    if (!quietEnoughToAsk() || !await call('checkin_due') || !quietEnoughToAsk()) return;
    call('checkin_asked');
    showCard({ html: "How's today going?", secondary: 'Not today', choices: MOODS.map(mood => ({
        text: mood.face, label: mood.label, run: () => {
            if (mood.gentle) gentleUntil = Date.now() + 2 * 3600 * 1000;  // no surprises or antics for a while
            lumiState.react(mood.react, true);
            say(mood.reply, 3500);
        } })) });
}
setTimeout(maybeCheckIn, 12000);  // after the hello
setInterval(maybeCheckIn, 60000);  // and when a new day arrives while Lumi is running
