// Settings pages of the Lumi window. In its own scope: toolbox.js shares the page and uses some of the same names.
(function () {
const $ = id => document.getElementById(id);
const api = () => window.pywebview && window.pywebview.api;
// Your Lumi's name, used wherever the page speaks of it
const nameFixedText = createNamer(document.body);  // made now, before anything is added to the page
let petName = 'Lumi';
const named = text => withName(text, petName);
function useName(name) {
    petName = name || 'Lumi';
    nameFixedText(petName);
}

// --- SAVING ---
function save(key, value, messageEl) {
    return api().set(key, value).then(res => {
        if (messageEl) {
            messageEl.textContent = res.ok ? 'Saved' : named(res.error);
            messageEl.className = 'message ' + (res.ok ? 'ok' : 'error');
            if (res.ok) setTimeout(() => { if (messageEl.textContent === 'Saved') messageEl.textContent = ''; }, 2000);
        }
        return res;
    });
}

// Peeking is only for a Lumi that sits under the island
function syncLumiRows() {
    const shown = $('lumi_visible').checked;
    $('row-lumi-layout').classList.toggle('disabled', !shown);
    $('row-lumi-idle').classList.toggle('disabled', !shown || $('lumi_layout').value === 'pill');
}

function syncPositionRow() {
    const free = document.querySelector('input[name=anchor]:checked')?.value === 'free';
    $('row-monitor').classList.toggle('disabled', free);
    $('monitor').disabled = free;
}

// Not "keys": pywebview runs every reply beside a global `var keys`, and a clash makes the page drop them all
let values = {}, providers = {}, keyInfo = {};

function load() {
    api().get().then(res => {
        ({ values, providers, keys: keyInfo } = res);
        useName((res.friendship || {}).pet_name);
        $('data-dir').textContent = res.data_dir || "the app's data folder";
        renderGuides();
        const { monitors, hotkey_error, colors, skins } = res;
        for (const key of TOGGLES) $(key).checked = !!values[key];
        $('claude_permissions').checked = !!values.claude_permissions;
        showHookRemoval(values.claude_hook && !values.claude_permissions);
        renderSwatches(colors, values.lumi_color);
        renderSkins(skins, colors);
        renderFriendship(res.friendship);
        cardLook = { skins, colors };
        drawCard();
        $('weather_city').value = values.weather_city || '';
        showWeather();
        $('sound_volume').value = values.sound_volume ?? 60;
        syncSoundRow();
        document.querySelectorAll('input[name=anchor]').forEach(r => { r.checked = r.value === values.anchor; });
        $('monitor').innerHTML = monitors.map((m, i) => `<option value="${i}">${m}</option>`).join('');
        $('monitor').value = String(Math.min(values.monitor, monitors.length - 1));
        $('motion').value = values.motion === 'reduced' ? 'off' : values.motion; // older setting name
        $('lumi_idle').value = values.lumi_idle === 'always' ? 'always' : 'peek';
        $('lumi_layout').value = values.lumi_layout === 'pill' ? 'pill' : 'under';
        syncLumiRows();
        $('hotkey').value = values.hotkey;
        $('voice_mode').value = values.voice_mode;
        $('voice_hotkey').value = values.voice_hotkey || '';
        $('quiet_from').value = values.quiet_from;
        $('quiet_to').value = values.quiet_to;
        syncQuietRow();
        loadMicrophones();
        api().muted_apps().then(showMutedApps);
        api().notice_problem().then(text => { $('msg-notify').textContent = text; });
        $('voice_choice').innerHTML = Object.entries(res.voices).map(([id, name]) => `<option value="${id}">${name} (natural)</option>`).join('')
            + '<option value="windows">Windows voice (works offline)</option>';
        $('voice_choice').value = values.voice_engine === 'windows' ? 'windows' : values.voice_name;
        $('live_model').value = values.live_model;
        $('custom_url').value = values.custom_url;
        $('ai_provider').innerHTML = Object.entries(providers).map(([name, p]) => `<option value="${name}">${p.label}</option>`).join('');
        $('ai_provider').value = values.ai_provider in providers ? values.ai_provider : 'gemini';
        syncProvider();
        if (hotkey_error) { $('msg-hotkey').textContent = hotkey_error; $('msg-hotkey').className = 'message error'; }
        $('island_priority').value = values.island_priority === 'agent' ? 'agent' : 'focus';
        syncPositionRow();
        syncVoiceRow();
        refreshAiStatus();
    }).finally(() => {
        // The saved values are drawn: from the next frame on, switches and the preview animate when you change them
        requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.remove('loading')));
    });
}

const TOGGLES = ['auto_start', 'hide_in_fullscreen', 'scroll_volume', 'lumi_visible', 'celebrations', 'weekly_summary', 'snacks', 'checkin', 'agent_watch', 'seasonal_skins', 'sounds', 'react_to_pc', 'outfits',
    'tray_icon', 'notify_windows', 'quiet_in_focus', 'quiet_hours', 'clipboard_history'];
$('usage-refresh').addEventListener('click', async () => {
    const button = $('usage-refresh');
    button.disabled = true;
    try {
        const result = await api().agent_usage();
        const container = $('agent-usage');
        container.replaceChildren();
        for (const [key, label] of [['claude', 'Claude Code'], ['codex', 'Codex']]) {
            const sample = result[key];
            const row = document.createElement('div');
            row.className = 'usage-row';
            const title = document.createElement('b');
            title.textContent = label;
            row.append(title);
            const note = document.createElement('div');
            note.textContent = sample.windows.length ? `${sample.stale ? 'Older snapshot' : 'Snapshot'}: ${new Date(sample.observed_at * 1000).toLocaleString()}`
                : 'No current allowance data available.';
            row.append(note);
            for (const window of sample.windows) {
                const line = document.createElement('div');
                line.className = 'usage-window';
                const amount = document.createElement('span'), reset = document.createElement('span'), bar = document.createElement('progress');
                amount.textContent = `${window.label}: ${window.remaining}% left`;
                reset.textContent = `Resets ${new Date(window.resets_at * 1000).toLocaleString()}`;
                bar.max = 100; bar.value = window.remaining;
                bar.setAttribute('aria-label', `${label}, ${window.label}, allowance remaining`);
                line.append(amount, reset, bar); row.append(line);
            }
            container.append(row);
        }
        $('usage-handoff').hidden = !Object.values(result).some(sample => sample.low);
    } catch (_) { $('agent-usage').textContent = 'Could not read usage. Try again.'; }
    finally { button.disabled = false; }
});
$('usage-setup').addEventListener('click', async () => {
    const setup = await api().claude_usage_setup();
    $('usage-setup-json').textContent = setup.snippet;
    $('usage-setup-details').hidden = !$('usage-setup-details').hidden;
});
let permissionPreview = null, permissionRemoving = false;
function showHookRemoval(show) { $('row-hook-remove').hidden = !show; }
function permissionNote(text, kind = '') {
    $('permission-message').textContent = text;
    $('permission-message').className = 'message ' + kind;
}
// The same panel for adding Lumi's entry and for taking it out: nothing is written until you confirm
async function reviewPermissionChange(removing) {
    const preview = await (removing ? api().claude_removal_preview() : api().claude_permission_preview());
    permissionRemoving = removing;
    permissionPreview = null;
    permissionNote(preview.ok ? '' : preview.error, preview.ok ? '' : 'error');
    if (preview.ok && removing && !preview.changed) { $('permission-setup').hidden = true; showHookRemoval(false); return; }
    $('permission-setup').hidden = false;
    $('permission-confirm').hidden = !preview.ok;
    if (!preview.ok) return;
    permissionPreview = preview;
    $('permission-path').textContent = `Settings: ${preview.path}`;
    $('permission-backup').textContent = `Backup: ${preview.backup}`;
    $('permission-before').textContent = preview.before;
    $('permission-after').textContent = preview.after;
    $('permission-confirm').textContent = removing ? 'Back up settings and remove' : 'Back up settings and enable';
    $('permission-cancel').textContent = removing ? 'Keep it' : 'Cancel';
}
$('claude_permissions').addEventListener('change', async () => {
    if (!$('claude_permissions').checked) {
        await api().disable_claude_permissions();  // off at once; taking the entry out is offered next
        await reviewPermissionChange(true);
        return;
    }
    $('claude_permissions').checked = false;  // only the final confirmation enables it
    await reviewPermissionChange(false);
});
$('permission-remove').addEventListener('click', () => reviewPermissionChange(true));
$('permission-cancel').addEventListener('click', () => {
    $('permission-setup').hidden = true;
    permissionPreview = null;
    if (permissionRemoving) showHookRemoval(true);
});
$('permission-confirm').addEventListener('click', async () => {
    if (!permissionPreview) return;
    const removing = permissionRemoving;
    const result = await (removing ? api().remove_claude_hook(permissionPreview.fingerprint)
        : api().enable_claude_permissions(permissionPreview.fingerprint));
    const done = removing ? 'Removed.' : 'Enabled.';
    permissionNote(result.ok ? `${done} ${result.backup ? 'Backup: ' + result.backup : 'There was no settings file to back up.'}` : result.error, result.ok ? 'ok' : 'error');
    if (!result.ok) return;
    permissionPreview = null;
    $('claude_permissions').checked = !removing;
    showHookRemoval(false);
});
const COLOR_NAMES = { cloud: 'Cloud', peach: 'Peach', mint: 'Mint', sky: 'Sky', lilac: 'Lilac', butter: 'Butter' };

// Lumi's colour: a swatch per preset, with a small live preview of Lumi on the island's black
function renderSwatches(colors, current) {
    $('swatches').innerHTML = Object.entries(colors).map(([key, hex]) =>
        `<label class="swatch" title="${COLOR_NAMES[key] || key}"><input type="radio" name="lumi_color" value="${key}" aria-label="${COLOR_NAMES[key] || key}" ${key === current ? 'checked' : ''}><span style="background:${hex}"></span></label>`).join('');
    $('preview-blob').style.background = colors[current] || colors.cloud;
    document.querySelectorAll('input[name=lumi_color]').forEach(r => r.addEventListener('change', () => {
        $('preview-blob').style.background = colors[r.value];
        document.querySelector('[data-skin=classic] .skin-lumi')?.style.setProperty('--body', colors[r.value]);
        save('lumi_color', r.value);
    }));
}

// A tile for each skin, drawn with the same art as the island. Picking one brings Lumi out to show it off
const SKIN_FACE = '<rect fill="#1C1C1E" class="eye-open" x="17" y="15" width="8" height="12" rx="4"/><rect fill="#1C1C1E" class="eye-open" x="35" y="15" width="8" height="12" rx="4"/>'
    + '<circle fill="#FFF" class="eye-glint" cx="22.4" cy="17.8" r="1.6"/><circle fill="#FFF" class="eye-glint" cx="40.4" cy="17.8" r="1.6"/>'
    + '<circle fill="#FFF" class="eye-glint" cx="19.3" cy="23.6" r=".75"/><circle fill="#FFF" class="eye-glint" cx="37.3" cy="23.6" r=".75"/>'
    + '<g class="tile-cheeks" fill="#FF8FA3" opacity=".3"><ellipse cx="13" cy="30" rx="3.2" ry="1.9"/><ellipse cx="47" cy="30" rx="3.2" ry="1.9"/></g>';
function renderSkins(skins, colors) {
    $('skins').innerHTML = Object.entries(skins).map(([key, skin]) =>
        `<label class="skin-tile" data-skin="${key}"><input type="radio" name="skin" value="${key}" aria-label="${skin.name}" ${key === values.skin ? 'checked' : ''}>`
        + `<span class="skin-stage"><span class="skin-lumi lumi-shape" style="--body:${skin.color || colors[values.lumi_color] || colors.cloud}">`
        + `<svg viewBox="0 0 60 50" aria-hidden="true">${LUMI_SKIN_ART[key] || ''}${SKIN_FACE}</svg></span></span>`
        + `<span class="skin-name">${skin.name}</span></label>`).join('');
    document.querySelectorAll('input[name=skin]').forEach(r => r.addEventListener('change', () => {
        save('skin', r.value).then(res => {
            if (!res.ok) return;
            values.skin = r.value;
            drawCard();
            syncColorRow();
            api().preview('happy');
        });
    }));
    syncColorRow();
}
// The colour swatches paint only the Classic skin; the others bring their own colours
function syncColorRow() {
    const classic = values.skin === 'classic';
    $('row-color').classList.toggle('disabled', !classic);
    $('color-help').textContent = classic ? named("Lumi's body colour") : 'The Classic skin only. This skin has its own colours.';
    document.querySelectorAll('input[name=lumi_color]').forEach(r => { r.disabled = !classic; });
}

// The rows below the provider follow the chosen provider: its key, its model, and (for "Other") its server
function syncProvider() {
    const name = $('ai_provider').value, p = providers[name], key = keyInfo[name];
    $('row-url').classList.toggle('gone', name !== 'custom');
    $('row-backup').classList.toggle('gone', name !== 'gemini');
    $('gemini_backup_model').value = values.gemini_backup_model || '';
    $('key-title').textContent = name === 'custom' ? 'API key (optional)' : p.label + ' API key';
    $('key-help').textContent = key.from_env ? `The ${key.env} environment variable is set and is used first.`
        : name === 'custom' ? 'Only if your server asks for one. Stored in Windows Credential Manager.'
        : named('Needed for Lumi to answer. Stored in Windows Credential Manager, not in a file.');
    $('api_key').placeholder = key.set ? 'Saved (type to replace)' : 'Paste your key';
    $('remove-key').hidden = !key.set;
    $('chat_model').value = values[p.model_key] || '';
    $('model-list').innerHTML = p.models.map(m => `<option value="${m}">`).join('');
    $('model-help').textContent = name === 'custom' ? 'The model name your server uses, for example llama3.2. Small local models may not use tools well.'
        : `Used for typed chat and standard voice. Check it's available on your ${p.label} account.`;
    syncVoiceRow();
}

function syncVoiceRow() {
    const liveOk = !!(providers[$('ai_provider').value] || {}).live;
    $('voice_mode').querySelector('option[value=live]').disabled = !liveOk;
    $('row-live-model').classList.toggle('disabled', $('voice_mode').value !== 'live' || !liveOk);
    const m = $('msg-voice');
    if (!liveOk && $('voice_mode').value === 'live') { m.textContent = 'Live voice needs Gemini, so the mic uses standard voice for now.'; m.className = 'message'; }
    else if (m.textContent.startsWith('Live voice needs')) m.textContent = '';
}

// "Set up AI": until Lumi has an AI behind it, a banner on the AI page, a dot on its tab and a pointer on the other pages
const KEY_PAGE_NAMES = { gemini: 'Gemini', claude: 'Claude', openai: 'OpenAI' };
async function refreshAiStatus() {
    const st = await api().ai_status();
    if (!st) return;
    const setup = !st.ready || (st.provider === 'custom' && st.server_running === false);
    $('ai-banner').hidden = !setup;
    document.querySelectorAll('.setup-note').forEach(n => { n.hidden = !setup; });
    document.querySelector('.nav[data-page=ai]').classList.toggle('needs-setup', setup);
    if (!setup) return;
    const local = st.provider === 'custom';
    $('banner-title').textContent = named(local ? "Lumi can't reach your model yet" : 'Lumi needs an AI to chat');
    $('banner-text').textContent = local
        ? "Nothing is answering at your server address. Start Ollama (or your server), or paste a key to use an online model instead."
        : st.key_url
            ? `Paste a ${KEY_PAGE_NAMES[st.provider] || st.label} key to start chatting. Gemini has a free tier. The key is kept in Windows Credential Manager, never in a file.`
            : 'Add a key for your provider below to start chatting.';
    $('form-banner-key').hidden = local;
    $('banner_key').placeholder = `Paste your ${KEY_PAGE_NAMES[st.provider] || st.label} key`;
    $('banner-get-key').textContent = local ? 'Get Ollama' : `Get a ${st.provider === 'gemini' ? 'free ' : ''}key`;
    $('banner-get-key').dataset.which = local ? 'ollama' : st.provider;
    $('banner-get-key').hidden = !(local || st.key_url);
    $('banner-local').hidden = local;
}
$('form-banner-key').addEventListener('submit', async e => {
    e.preventDefault();
    const value = $('banner_key').value.trim(), m = $('msg-banner');
    if (!value) return;
    const res = await api().set_api_key(value, (await api().ai_status()).provider);
    m.textContent = res.ok ? named('Key saved. Lumi can chat now.') : res.error;
    m.className = 'message ' + (res.ok ? 'ok' : 'error');
    if (res.ok) { $('banner_key').value = ''; load(); }
});
$('banner-get-key').addEventListener('click', () => api().open_key_page($('banner-get-key').dataset.which));
$('banner-local').addEventListener('click', async () => {
    const res = await api().use_local_model(), m = $('msg-banner');
    m.textContent = !res.ok ? res.error
        : res.server_running !== false ? named('Using your own model. Lumi can chat now.')
        : 'Switched to a model on this PC, but nothing is running there yet. Install Ollama, start it, and pull a model such as llama3.2.';
    m.className = 'message ' + (res.ok && res.server_running !== false ? 'ok' : 'error');
    load();
});

// The key is written to Windows Credential Manager and never read back into this page
function saveKey(value) {
    return api().set_api_key(value, $('ai_provider').value).then(res => {
        const m = $('msg-ai');
        m.textContent = res.ok ? (value ? 'Key saved' : 'Key removed') : res.error;
        m.className = 'message ' + (res.ok ? 'ok' : 'error');
        if (res.ok) { $('api_key').value = ''; load(); }
    });
}

// Your friendship: the level, the way to the next one, and what it has unlocked so far
function renderFriendship(f) {
    if (!f) return;
    useName(f.pet_name);
    const { bond, levels, accessories, moves } = f, next = bond.next;
    const percent = next ? Math.round(100 * (bond.points - bond.from) / (next.at - bond.from)) : 100;
    $('bond-level').textContent = `Level ${bond.level} · ${bond.name}`;
    const gift = next ? [accessories[next.accessory], moves[next.move] && `the “${moves[next.move]}” move`].filter(Boolean).join(' and ') : '';
    const points = n => `${n} ${n === 1 ? 'point' : 'points'}`;
    $('bond-next').textContent = next ? `${points(next.at - bond.points)} to ${next.name}: unlocks ${gift}. Playing, chatting, focusing and starting your day together all count.`
        : "You've unlocked everything. Thank you for being such good company.";
    $('bond-bar').querySelector('i').style.width = percent + '%';
    $('bond-bar').setAttribute('aria-valuenow', percent);
    if (document.activeElement !== $('pet_name')) $('pet_name').value = f.pet_name;
    $('personality').replaceChildren(...Object.entries(f.personalities).map(([id, label]) => new Option(label, id)));
    $('personality').value = f.personality;
    // A locked choice says what it needs, so it never looks like a broken button
    const needed = (kind, id) => Math.max(0, ((levels.find(l => l[kind] === id) || {}).at || 0) - bond.points);
    $('accessory').replaceChildren(new Option('Nothing', 'none'), ...Object.entries(accessories).map(([id, label]) => {
        const have = bond.accessories.includes(id);
        const option = new Option(have ? label : `🔒 ${label}: ${points(needed('accessory', id))} more`, id);
        option.disabled = !have;
        return option;
    }));
    $('accessory').value = f.accessory;
    const locked = Object.keys(accessories).find(id => !bond.accessories.includes(id));
    $('wear-help').textContent = locked
        ? `🔒 Locked until you're closer. ${accessories[locked]} needs ${points(needed('accessory', locked))} more (you have ${bond.points}). Earn points by playing, chatting, focusing or starting your day with Lumi.`
        : 'Pick something for Lumi to wear on the island';
    $('moves-help').textContent = bond.moves.length < Object.keys(moves).length
        ? '🔒 Locked moves unlock with the same friendship points. Press an unlocked one to see it.'
        : 'Press one to see it';
    $('bond-moves').replaceChildren(...Object.entries(moves).map(([id, label]) => {
        const b = document.createElement('button'), have = bond.moves.includes(id);
        b.type = 'button'; b.className = 'chip'; b.disabled = !have;
        b.textContent = have ? label : `🔒 ${label}: ${points(needed('move', id))} more`;
        b.addEventListener('click', () => api().preview(id));
        return b;
    }));
}
const refreshFriendship = () => api().friendship().then(renderFriendship);
$('form-name').addEventListener('submit', e => {
    e.preventDefault();
    save('pet_name', $('pet_name').value, $('msg-bond')).then(r => { if (r.ok) { $('pet_name').blur(); refreshFriendship().then(() => { drawCard(); renderGuides(); syncProvider(); syncColorRow(); }); } });
});
$('personality').addEventListener('change', () => save('personality', $('personality').value, $('msg-bond')).then(r => { if (r.ok) api().preview('greet'); }));
$('accessory').addEventListener('change', () => save('accessory', $('accessory').value, $('msg-bond')).then(drawCard));

// The share card: drawn here from your numbers and the skin being worn, saved by Python to your Pictures folder
let cardLook = null, cardPng = null;
async function drawCard() {
    const data = await api().card_data();
    if (!data || !cardLook) return;
    const { skins, colors } = cardLook;
    const color = (skins[data.skin] || {}).color || colors[$('swatches').querySelector('input:checked')?.value || values.lumi_color] || colors.cloud;
    const cheeks = ['robot', 'pixel', 'hologram', 'star'].includes(data.skin) ? '' : SKIN_FACE.slice(SKIN_FACE.indexOf('<g class="tile-cheeks"'));
    const face = SKIN_FACE.slice(0, SKIN_FACE.indexOf('<g class="tile-cheeks"')) + cheeks;
    cardPng = await lumiCardPng(lumiCardSvg(data, { color, art: LUMI_SKIN_ART[data.skin] || '', face, accessory: lumiAccessoryArt(data.accessory, data.skin) }));
    $('card-preview').src = cardPng;
}
$('save-card').addEventListener('click', async () => {
    const m = $('msg-card');
    try {
        await drawCard();  // today's numbers
        const res = await api().save_card(cardPng);
        m.textContent = res.ok ? `Saved ${res.name}` : res.error;
        m.className = 'message ' + (res.ok ? 'ok' : 'error');
    } catch (e) {
        console.error(e);
        m.textContent = "The card couldn't be drawn.";
        m.className = 'message error';
    }
});
// What the weather check last found, once it has looked up the town you saved
async function showWeather(tries = 0) {
    const w = await api().weather_status();
    const m = $('msg-weather');
    if (!w || !w.town) { m.textContent = ''; return; }
    if (w.checking && tries < 20) { m.textContent = 'Checking the weather…'; m.className = 'message'; setTimeout(() => showWeather(tries + 1), 700); return; }
    m.textContent = w.error || (w.checking ? '' : `${w.place}: ${w.raining ? 'raining' : 'not raining'} right now.`);
    m.className = 'message ' + (w.error ? 'error' : '');
}
$('form-town').addEventListener('submit', e => {
    e.preventDefault();
    save('weather_city', $('weather_city').value, $('msg-weather')).then(r => { if (r.ok) showWeather(); });
});

// Toggles and selects save as soon as they change
for (const key of TOGGLES) {
    $(key).addEventListener('change', () => save(key, $(key).checked));
}
document.querySelectorAll('input[name=anchor]').forEach(r => r.addEventListener('change', () => { save('anchor', r.value); syncPositionRow(); }));
$('monitor').addEventListener('change', () => save('monitor', parseInt($('monitor').value, 10)));
$('island_priority').addEventListener('change', () => save('island_priority', $('island_priority').value));
$('motion').addEventListener('change', () => save('motion', $('motion').value));
$('lumi_idle').addEventListener('change', () => save('lumi_idle', $('lumi_idle').value));
$('lumi_layout').addEventListener('change', () => { save('lumi_layout', $('lumi_layout').value); syncLumiRows(); });
$('lumi_visible').addEventListener('change', syncLumiRows);
// The volume only matters with sounds on; letting go of the slider plays a jingle at the new volume
function syncSoundRow() {
    $('row-volume').classList.toggle('disabled', !$('sounds').checked);
    $('sound_volume').disabled = !$('sounds').checked;
}
$('sounds').addEventListener('change', syncSoundRow);
$('sound_volume').addEventListener('change', () => {
    save('sound_volume', parseInt($('sound_volume').value, 10)).then(res => { if (res.ok) api().preview('jingle'); });
});

// Text fields save on their Save button (or Enter)
$('form-hotkey').addEventListener('submit', e => { e.preventDefault(); save('hotkey', $('hotkey').value, $('msg-hotkey')).then(r => { if (r.ok) load(); }); });
$('ai_provider').addEventListener('change', () => {
    const name = $('ai_provider').value;
    save('ai_provider', name, $('msg-ai')).then(r => { if (r.ok) { values.ai_provider = name; refreshAiStatus(); } });
    syncProvider();
});
$('form-model').addEventListener('submit', e => {
    e.preventDefault();
    const key = providers[$('ai_provider').value].model_key, value = $('chat_model').value.trim();
    save(key, value, $('msg-ai')).then(r => { if (r.ok) values[key] = value; });
});
$('form-backup').addEventListener('submit', e => {
    e.preventDefault();
    const value = $('gemini_backup_model').value.trim();
    save('gemini_backup_model', value, $('msg-ai')).then(r => { if (r.ok) values.gemini_backup_model = value; });
});
$('form-url').addEventListener('submit', e => {
    e.preventDefault();
    const value = $('custom_url').value.trim();
    save('custom_url', value, $('msg-ai')).then(r => { if (r.ok) values.custom_url = value; });
});
$('form-key').addEventListener('submit', e => {
    e.preventDefault();
    const value = $('api_key').value.trim();
    if (value) saveKey(value);
});
$('remove-key').addEventListener('click', () => saveKey(''));
// One list for both settings: a natural voice by name, or the built-in Windows voice
$('voice_choice').addEventListener('change', async () => {
    const choice = $('voice_choice').value, natural = choice !== 'windows';
    if (natural) await save('voice_name', choice);
    const res = await save('voice_engine', natural ? 'natural' : 'windows', $('msg-voice'));
    if (res.ok) Object.assign(values, { voice_engine: natural ? 'natural' : 'windows' }, natural ? { voice_name: choice } : {});
});
$('test-voice').addEventListener('click', () => api().test_voice());
$('form-voice-hotkey').addEventListener('submit', e => { e.preventDefault(); save('voice_hotkey', $('voice_hotkey').value.trim(), $('msg-voice-hotkey')); });
// Quiet hours, muted apps and the microphone
function syncQuietRow() {
    $('row-quiet').classList.toggle('disabled', !$('quiet_hours').checked);
    $('quiet_from').disabled = $('quiet_to').disabled = !$('quiet_hours').checked;
}
$('quiet_hours').addEventListener('change', syncQuietRow);
for (const key of ['quiet_from', 'quiet_to']) $(key).addEventListener('change', () => { if ($(key).value) save(key, $(key).value); });
$('notify_windows').addEventListener('change', () => setTimeout(() => api().notice_problem().then(text => { $('msg-notify').textContent = text; }), 2500));
function showMutedApps(apps) {
    $('row-muted').hidden = !apps.length;
    $('muted-apps').replaceChildren(...apps.map(app => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'chip'; b.textContent = app;
        b.setAttribute('aria-label', `Unmute ${app}`);
        b.addEventListener('click', () => api().unmute_app(app).then(showMutedApps));
        return b;
    }));
}
function loadMicrophones() {
    api().microphones().then(({ names, blocked }) => {
        const chosen = values.mic_device || '';
        const list = [['', 'Windows default'], ...names.map(n => [n, n])];
        if (chosen && !names.includes(chosen)) list.push([chosen, `${chosen} (not connected)`]);
        $('mic_device').replaceChildren(...list.map(([value, label]) => new Option(label, value)));
        $('mic_device').value = chosen;
        $('row-mic-blocked').hidden = !blocked;
    });
}
$('mic_device').addEventListener('change', () => { values.mic_device = $('mic_device').value; save('mic_device', values.mic_device); });
$('mic-windows').addEventListener('click', () => api().open_windows_settings('microphone'));
$('voice_mode').addEventListener('change', () => { save('voice_mode', $('voice_mode').value, $('msg-voice')).then(syncVoiceRow); syncVoiceRow(); });
$('form-live-model').addEventListener('submit', e => { e.preventDefault(); save('live_model', $('live_model').value.trim(), $('msg-voice')); });
// Guides: one row each, built from lumi-guides.js; a tick for the ones you've finished
let guideRender = 0;
async function renderGuides() {
    const box = $('guides-list'), mine = ++guideRender;
    const seen = new Set(((await api().guides()) || []).filter(g => g.seen).map(g => g.id));
    if (mine !== guideRender) return;
    box.querySelectorAll('.row').forEach(r => r.remove());
    for (const g of window.LUMI_GUIDES || []) {
        const row = document.createElement('div');
        row.className = 'row';
        const label = document.createElement('div');
        label.className = 'label';
        const b = document.createElement('b'), span = document.createElement('span');
        b.textContent = named(g.title) + (seen.has(g.id) ? '  ✓' : '');
        span.textContent = named(g.blurb);
        label.append(b, span);
        const btn = document.createElement('button');
        btn.type = 'button'; btn.className = 'btn'; btn.textContent = 'Show me';
        btn.setAttribute('aria-label', 'Show the guide: ' + named(g.title));
        btn.addEventListener('click', () => api().start_guide(g.id));
        row.append(label, btn);
        box.append(row);
    }
}
for (const [id,label] of Object.entries({excited:'Excited',relaxed:'Relaxed',shocked:'Shocked',confused:'Confused',disappointed:'Disappointed',frustrated:'Frustrated',embarrassed:'Embarrassed',proud:'Proud',confident:'Confident',affectionate:'Affectionate',playful:'Playful',mischievous:'Mischievous',sleeping:'Sleeping',dreaming:'Dreaming',waking:'Waking',stretch:'Stretch',roll:'A little roll'})) {
    const button=document.createElement('button');button.type='button';button.className='chip';button.dataset.preview=id;button.textContent=label;$('character-previews').append(button);
}
document.querySelectorAll('[data-preview]').forEach(b => b.addEventListener('click', () => api().preview(b.dataset.preview)));

// About and Support: open Lumi's own pages on GitHub (Python opens only its fixed addresses)
document.querySelectorAll('[data-doc]').forEach(b => b.addEventListener('click', () => api().open_doc(b.dataset.doc)));

// Support Lumi: copy a mobile money number
document.querySelectorAll('[data-copy]').forEach(b => b.addEventListener('click', () => {
    const msg = $('msg-support');
    api().copy_support_number(b.dataset.copy).then(res => {
        msg.textContent = res.ok ? `Copied ${res.number}` : res.error;
        msg.className = 'message ' + (res.ok ? 'ok' : 'error');
    });
}));

if (api() && api().get) { load(); renderGuides(); }
else window.addEventListener('pywebviewready', () => { load(); renderGuides(); });
// Back from a guide: the ticks may have changed
window.addEventListener('focus', () => { if (api() && api().guides) { renderGuides(); refreshFriendship(); } });
})();
