/* Quick actions inside the island: selected text, dictation, a dropped file, agent limits and the next meeting.
   One card does all of them: a title, some text, and a few buttons. Loaded after island.js. */
let actionRun = 0;  // a slow answer for a card that has since been closed or replaced is ignored

function showAction({ title, text = '', note = '', tone = '', buttons = [], meters = [] }) {
    if (permissionRequests.length) return false;  // an agent waiting for you comes first
    actionRun++;
    $('action-title').textContent = title;
    $('action-ui').dataset.tone = tone;
    $('action-text').textContent = text;
    $('action-text').hidden = !text;
    $('action-note').textContent = note;
    $('action-meters').replaceChildren(...meters.map(meter => {
        const row = document.createElement('div'), label = document.createElement('span'), bar = document.createElement('progress');
        row.className = 'action-meter';
        label.textContent = meter.label;
        bar.max = 100;
        bar.value = meter.value;
        bar.classList.toggle('low', meter.value <= 10);
        bar.setAttribute('aria-label', meter.label);
        row.append(label, bar);
        return row;
    }));
    $('action-buttons').replaceChildren(...buttons.map((spec, index) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = spec.label;
        button.className = index === 0 ? 'primary' : '';
        button.addEventListener('click', e => { e.stopPropagation(); spec.run(); });
        return button;
    }));
    hideCard();
    clearTimeout(collapseTimer);
    setIslandState('action');
    $('action-text').scrollTop = 0;
    trackHitAreas(400);
    return true;
}

function closeAction() {
    actionRun++;
    if (state === 'action') setIslandState('idle');
}

// Calls Python and returns the value, or shows why it didn't work. null when there's nothing to show any more
async function quick(method, ...args) {
    const run = actionRun;
    const result = await call('quick', method, ...args);
    if (run !== actionRun) return null;
    if (!result || !result.ok) {
        showAction({ title: "That didn't work", text: (result && result.error) || 'Try again.', buttons: [{ label: 'Close', run: closeAction }] });
        return null;
    }
    return result.value;
}

const copyThenClose = text => async () => { if (await quick('copy', text) !== null) { closeAction(); showToast('Copied'); } };

function showAnswer(title, answer, source) {
    showAction({ title, text: answer, buttons: [{ label: 'Copy', run: copyThenClose(answer) },
        { label: 'Open in Tools', run: () => { call('open_tools_text', source); closeAction(); } }] });
}

async function askAbout(title, source, task) {
    showAction({ title, text: 'Thinking…' });
    const answer = await quick('text_help', source, task);
    if (answer !== null) showAnswer(title, answer, source);
}

function quickSelection({ text, provider }) {
    const ask = (label, title, task) => ({ label, run: () => askAbout(title, text, task) });
    showAction({ title: 'Selected text', text, note: `Choosing an action sends this to ${provider}.`,
        buttons: [ask('Explain', 'Explanation', 'explain'), ask('Summarise', 'Summary', 'summarize'),
            ask('Translate', 'In English', 'translate'),
            { label: 'More', run: () => { call('open_tools_text', text); closeAction(); } }] });
}

function quickFile(file, name, encoded) {
    const ask = (label, title, task) => ({ label, run: async () => {
        if (!file.image) return askAbout(title, file.text, task);
        showAction({ title, text: 'Thinking…' });
        const answer = await quick('image_help', file.image, task === 'summarize' ? 'Summarize this image.' : 'Explain this image.');
        if (answer !== null) showAnswer(title, answer, '');
    } });
    showAction({ title: file.name, text: file.image ? 'Picture' : file.text.slice(0, 600) || 'No readable text in this file.',
        note: file.provider ? `Summarise or Explain sends this file to ${file.provider}.` : '',
        buttons: [ask('Summarise', 'Summary', 'summarize'), ask('Explain', 'Explanation', 'explain'),
            { label: 'Open in Tools', run: () => { call('open_tools_file', name, encoded); closeAction(); } }] });
}

function quickDictation({ phase, text, error }) {
    if (phase === 'recording') showAction({ title: 'Listening', text: 'Release Ctrl+Alt+D when you finish.', tone: 'green' });
    else if (phase === 'transcribing') showAction({ title: 'Writing it down', text: 'One moment…', tone: 'green' });
    else if (phase === 'error') showAction({ title: "Dictation didn't work", text: error, buttons: [{ label: 'Close', run: closeAction }] });
    else showAction({ title: 'Check, then insert', text, tone: 'green', buttons: [
        { label: 'Insert', run: async () => { if (await quick('insert_dictation', text) !== null) closeAction(); } },
        { label: 'Copy', run: copyThenClose(text) },
        { label: 'Discard', run: closeAction }] });
}

function quickUsage(data) {
    const meters = [], missing = [];
    for (const [key, name] of [['claude', 'Claude'], ['codex', 'Codex']]) {
        const info = data[key] || { windows: [] };
        if (!info.windows.length) { missing.push(name); continue; }
        for (const w of info.windows) {
            const reset = new Date(w.resets_at * 1000).toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' });
            meters.push({ label: `${name} ${w.label}: ${Math.round(w.remaining)}% left, resets ${reset}${info.stale ? ' (older reading)' : ''}`, value: w.remaining });
        }
    }
    showAction({ title: 'Agent limits', meters, note: missing.length ? `No reading for ${missing.join(' or ')} yet.` : '',
        buttons: [{ label: 'Close', run: closeAction }] });
}

async function quickMeeting() {
    showAction({ title: 'Next meeting', text: 'Reading your Outlook calendar…' });
    const meetings = await quick('meetings');
    if (meetings === null) return;
    const next = meetings[0];
    if (!next) return showAction({ title: 'Next meeting', text: 'Nothing in the next seven days.', buttons: [{ label: 'Close', run: closeAction }] });
    const minutes = Math.max(0, Math.ceil((next.starts_at * 1000 - Date.now()) / 60000));
    const when = minutes < 60 ? `in ${minutes} min` : new Date(next.starts_at * 1000).toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' });
    const buttons = next.join ? [{ label: 'Join', run: async () => { if (await quick('join_meeting', next.join) !== null) closeAction(); } }] : [];
    showAction({ title: next.title, text: `Starts ${when}`, tone: 'amber', buttons: buttons.concat({ label: 'Close', run: closeAction }) });
}

$('action-close').addEventListener('click', e => { e.stopPropagation(); closeAction(); });
