/* Quick actions inside the island: selected text, dictation, a dropped file, agent limits, the next meeting and unread mail.
   One card does all of them: a title, some text, and a few buttons. Loaded after island.js. */
let actionRun = 0;  // a slow answer for a card that has since been closed or replaced is ignored
let actionAfter = null;  // what to do once this card is closed

function showAction({ title, text = '', note = '', tone = '', buttons = [], meters = [], stacked = false, tall = stacked, onClose = null }) {
    if (permissionRequests.length) return false;  // an agent waiting for you comes first
    actionRun++;
    actionAfter = onClose;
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
        button.className = index === 0 && !stacked ? 'primary' : '';
        button.addEventListener('click', e => { e.stopPropagation(); spec.run(); });
        return button;
    }));
    hideCard();
    clearTimeout(collapseTimer);
    setIslandState('action');
    dom.island.classList.toggle('tall', tall);  // room for a quiz question or a card's answer
    dom.island.classList.toggle('stacked', stacked);  // long answers, one button per line
    placeLumi();  // under the panel, however tall it is
    $('action-text').scrollTop = 0;
    trackHitAreas(400);
    return true;
}

function closeAction() {
    actionRun++;
    const after = actionAfter;
    actionAfter = null;
    if (state === 'action') setIslandState('idle');
    if (after) after();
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
    const quizButton = file.image || !file.text ? [] : [{ label: 'Quiz me', run: () => quickQuiz({ text: file.text, source: file.name,
        provider: file.provider, ai: file.ai, shortest: 80 }) }];
    showAction({ title: file.name, text: file.image ? 'Picture' : file.text.slice(0, 600) || 'No readable text in this file.',
        note: file.provider ? `Summarise or Explain sends this file to ${file.provider}.` : '',
        buttons: [ask('Summarise', 'Summary', 'summarize'), ask('Explain', 'Explanation', 'explain'), ...quizButton,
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
    showAction({ title: 'Next meeting', text: 'Reading your calendar…' });
    const meetings = await quick('meetings');
    if (meetings === null) return;
    const next = meetings[0];
    if (!next) return showAction({ title: 'Next meeting', text: 'Nothing in the next seven days.', buttons: [{ label: 'Close', run: closeAction }] });
    const minutes = Math.max(0, Math.ceil((next.starts_at * 1000 - Date.now()) / 60000));
    const when = minutes < 60 ? `in ${minutes} min` : new Date(next.starts_at * 1000).toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' });
    const buttons = next.join ? [{ label: 'Join', run: async () => { if (await quick('join_meeting', next.join) !== null) closeAction(); } }] : [];
    showAction({ title: next.title, text: `Starts ${when}`, tone: 'amber', buttons: buttons.concat({ label: 'Close', run: closeAction }) });
}

async function quickMail() {
    showAction({ title: 'Unread mail', text: 'Checking Gmail…' });
    const status = await quick('google_status');
    if (status === null) return;
    if (!status.mail) return showAction({ title: 'Unread mail', text: 'Gmail is not connected yet.',
        buttons: [{ label: 'Set up', run: () => { call('open_email'); closeAction(); } }, { label: 'Close', run: closeAction }] });
    const mail = await quick('unread_mail');
    if (mail === null) return;
    const lines = mail.items.slice(0, 3).map(item => `${item.sender}: ${item.subject}`);
    showAction({ title: mail.count ? `${mail.count} unread` : 'Unread mail', text: lines.join('\n') || 'Nothing new. Nicely done.', tall: lines.join('').length > 150,
        buttons: [{ label: 'Open Gmail', run: () => { quick('open_google', 'mail'); closeAction(); } }, { label: 'Close', run: closeAction }] });
}

function quickDeadlines(items) {
    const done = items.length ? [{ label: 'Mark first done', run: async () => {
        if (await quick('remove_deadline', items[0].id) !== null) { closeAction(); showToast('Done, well done'); }
    } }] : [];
    showAction({ title: 'Deadlines',
        text: items.map(item => `${item.title}: ${daysText(daysLeft(item.date))}`).join('\n') || 'None yet. In the command bar, type: due Friday biology essay',
        buttons: done.concat({ label: items.length ? 'Add or edit' : 'Add one', run: () => { call('open_deadlines'); closeAction(); } }) });
}

// Quiz: recall cards from your own notes, on this PC; AI questions only if you ask for them
async function quickQuiz({ text, source, provider, ai, shortest }) {
    showAction({ title: 'Quiz me', text: 'Reading your notes…' });
    const deck = await quick('recall_start', text, source);
    if (!deck) return;
    const buttons = [];
    if (deck.cards.length) buttons.push({ label: 'Recall cards', run: () => recall(deck.cards) });
    const useAi = ai && text.length >= shortest;
    if (useAi) buttons.push({ label: 'AI questions', run: () => aiQuiz(text) });
    buttons.push({ label: 'Close', run: closeAction });
    const count = `${deck.total} ${deck.total === 1 ? 'card' : 'cards'}`;
    showAction({ title: 'Quiz me', buttons, note: useAi ? `AI questions sends your notes to ${provider}.` : '',
        text: !deck.cards.length ? 'No cards yet. Write lines like “Osmosis = movement of water”, or drop a file of notes on the island.'
            : deck.saved ? `${count} saved from earlier. They work offline.` : `${count} from ${source}. They work offline.` });
}

async function aiQuiz(text) {
    showAction({ title: 'Quiz me', text: 'Writing questions…' });
    const questions = await quick('make_quiz', text);
    if (questions) askQuestion(questions, 0, 0);
}

// One card: the front, then your own words, then whether you knew it
function showRecall(card, title, { done, extra = [] }) {
    const mark = async knew => { if (await quick('recall_mark', card.id, knew) !== null) done(knew); };
    const long = card.back.length > 120 || card.back.split('\n').length > 2;
    return showAction({ title, text: card.front, onClose: extra.onClose, buttons: [
        { label: 'Show answer', run: () => showAction({ title: 'Did you know it?', tall: long, onClose: extra.onClose,
            text: `${card.front}\n\n${card.back}`, buttons: [
                { label: 'Knew it', run: () => mark(true) },
                { label: 'Missed it', run: () => mark(false) },
                { label: 'Remove card', run: async () => { if (await quick('recall_remove', card.id) !== null) done(null); } }] }) },
        ...extra] });
}

function recall(cards, index = 0, results = []) {
    if (index === cards.length) {
        const missed = cards.filter((_, i) => results[i] === false), asked = results.filter(r => r !== null).length;
        return showAction({ title: 'Done', tone: 'green',
            text: `You knew ${asked - missed.length} of ${asked}.${missed.length ? ' Missed ones come back tomorrow.' : ''}`,
            buttons: (missed.length ? [{ label: 'Try missed now', run: () => recall(missed) }] : []).concat({ label: 'Close', run: closeAction }) });
    }
    showRecall(cards[index], `Card ${index + 1} of ${cards.length}`, { done: knew => recall(cards, index + 1, results.concat([knew])) });
}

// A finished Focus session asks one card, then carries on with the break offer
async function cardThen(next) {
    const result = await call('quick', 'recall_card');
    const card = result && result.ok && result.value;
    if (!card || state !== 'idle' || tourStep >= 0 || dom.card.classList.contains('visible')) return next();
    const extra = [{ label: 'Skip', run: closeAction }];
    extra.onClose = next;
    if (!showRecall(card, 'One quick card', { done: closeAction, extra })) next();
}

function askQuestion(questions, index, score) {
    const q = questions[index], last = index === questions.length - 1;
    showAction({ title: `Question ${index + 1} of ${questions.length}`, text: q.question, stacked: true,
        buttons: q.options.map((option, choice) => ({ label: option, run: () => {
            const right = choice === q.answer, total = score + right;
            showAction({ title: right ? 'Correct' : 'Not quite', tone: right ? 'green' : 'amber', stacked: true,
                text: `${q.question}\n\nAnswer: ${q.options[q.answer]}${q.why ? '\n' + q.why : ''}`,
                buttons: [{ label: last ? 'See my score' : 'Next question',
                    run: () => last ? quizScore(questions, total) : askQuestion(questions, index + 1, total) }] });
        } })) });
}

function quizScore(questions, score) {
    showAction({ title: 'Your score', text: `${score} of ${questions.length}`, tone: 'green',
        buttons: [{ label: 'Try again', run: () => askQuestion(questions, 0, 0) }, { label: 'Close', run: closeAction }] });
}

$('action-close').addEventListener('click', e => { e.stopPropagation(); closeAction(); });
