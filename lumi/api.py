import base64
import binascii
import os
import re
import subprocess
import threading
from datetime import datetime
from urllib.parse import quote_plus

from pathlib import Path

import webview

from . import bond, credentials, deadlines, notes, providers, reminders
from .config import DATA_DIR
from .pcwatch import PICTURES_ID, known_folder
from .agents import AGENTS
from . import permissions
from .config import EDITABLE, LIVE_VOICE_NOTICE, LUMI_COLORS, NATURAL_VOICE_NOTICE, SKINS, VOICE_NOTICE
from .providers import PROVIDERS
from .speech import VOICES
from .system import SystemHelpers, Volume
from .tools import ToolFailed, media_result

# Command-bar keywords, matched on the first word as you type
COMMANDS = [
    ('tools', 'Open Lumi Tools', 'settings'),
    ('usage', 'Show agent limits', 'hourglass'),
    ('meeting', 'Show your next meeting', 'hourglass'),
    ('email', 'Show unread Gmail', 'list'),
    ('due', 'Show your deadlines', 'hourglass'),
    ('quiz', 'Quiz me on my note', 'note'),
    ('focus', 'Start focus', 'hourglass'),
    ('break', 'Take a 5-minute break', 'hourglass'),
    ('note', 'Add to your note', 'note'),
    ('remind', 'Set a reminder', 'hourglass'),
    ('reminders', 'Show reminders', 'list'),
    ('chat', 'Chat with Lumi', 'lumi'),
    ('talk', 'Talk to Lumi', 'mic'),
    ('summary', 'Show your focus summary', 'hourglass'),
    ('play', 'Play', 'playpause'),
    ('pause', 'Pause', 'playpause'),
    ('next', 'Next track', 'next'),
    ('previous', 'Previous track', 'prev'),
    ('music', 'Show what\'s playing', 'music'),
    ('claude', 'Run Claude Code', 'agent'),
    ('codex', 'Run Codex', 'agent'),
    ('agents', 'Show agent sessions', 'agent'),
    ('dashboard', 'Open the dashboard', 'settings'),
    ('card', 'Share your Lumi card', 'lumi'),
    ('settings', 'Open Settings', 'settings'),
    ('quit', 'Quit Lumi Island', 'power'),
]
# Lumi's guides (their steps are in ui/lumi-guides.js): id, title, and words that find one in the command bar
GUIDES = [
    ('start', 'Getting started', 'start begin basics island shortcut hotkey'),
    ('ask', 'Asking Lumi', 'ask chat talk voice mic question speak'),
    ('command', 'The command bar', 'command bar search launcher shortcut hotkey apps'),
    ('dashboard', 'Your PC at a glance', 'dashboard pc memory battery network stats'),
    ('focus', 'Focus sessions', 'focus timer break pomodoro summary'),
    ('notes', 'Your quick note', 'note notes notepad'),
    ('music', 'Music', 'music media song player volume'),
    ('agents', 'Coding agents', 'agents agent claude codex code coding'),
    ('play', 'Play with Lumi', 'play pet petting giggle squish shake friend friendship bond name personality moves'),
    ('looks', "Lumi's looks and sounds", 'looks skin skins colour color christmas seasonal sound sounds'),
    ('menu', 'The menu', 'menu settings hide quit'),
]
GUIDE_IDS = {g[0] for g in GUIDES}
GUIDE_WORDS = {'guide', 'guides', 'tour', 'tours', 'tutorial', 'tutorials', 'help'}


def guide_results(rest):
    """Command-bar results for "guide [topic]": every guide, or the ones whose title or words match."""
    words = [w for w in rest.lower().split() if w not in ('a', 'the', 'to', 'on', 'for', 'me', 'with', 'how', 'use')]
    matches = [g for g in GUIDES if all(w in (g[1].lower() + ' ' + g[2]) for w in words)] if words else GUIDES
    return [{'kind': 'command', 'id': 'guide', 'arg': g[0], 'title': f'Guide: {g[1]}', 'glyph': 'list'} for g in matches]


REMINDER_WORDS = {'remind', 'reminder', 'reminders'}
DEADLINE_WORDS = {'due', 'deadline', 'deadlines'}
REMIND_EXAMPLE = 'Try: remind 20m stretch, or remind at 15:30 call mum'


# A query starting with one of these (or ending in "?") is probably meant for Lumi
QUESTION_WORDS = {'what', 'why', 'how', 'who', 'when', 'where', 'which', 'is', 'are', 'can', 'could', 'should',
                  'would', 'do', 'does', 'tell', 'explain', 'write', 'help', 'give', 'summarise', 'summarize',
                  'translate', 'remind', 'set', 'start', 'add', 'turn', 'make'}



CARD_MAX = 6 * 1024 * 1024  # the share card is a small picture; anything bigger isn't one
PNG_PREFIX = 'data:image/png;base64,'


def save_card_picture(data_url, folder, day=None):
    """Writes the share card the Settings page drew into folder, never over an earlier one. Returns its path;
    raises ValueError for anything that isn't a reasonably sized PNG. The page never chooses the name."""
    if not isinstance(data_url, str) or not data_url.startswith(PNG_PREFIX) or len(data_url) > CARD_MAX:
        raise ValueError('not a card')
    try:
        picture = base64.b64decode(data_url[len(PNG_PREFIX):], validate=True)
    except binascii.Error as e:
        raise ValueError('not a card') from e
    if not picture.startswith(b'\x89PNG\r\n\x1a\n'):
        raise ValueError('not a card')
    folder = Path(folder)
    folder.mkdir(parents=True, exist_ok=True)
    stem = f'lumi-card-{(day or datetime.now()).strftime("%Y-%m-%d")}'
    for number in range(1, 1000):
        path = folder / (f'{stem}.png' if number == 1 else f'{stem}-{number}.png')
        try:
            with open(path, 'xb') as out:
                out.write(picture)
            return path
        except FileExistsError:
            continue
    raise OSError('too many cards today')


# Where to get a key for each provider (opened from Settings and never taken from the page), and Ollama's download
KEY_PAGES = {'gemini': 'https://aistudio.google.com/apikey', 'claude': 'https://console.anthropic.com/settings/keys',
             'openai': 'https://platform.openai.com/api-keys', 'ollama': 'https://ollama.com/download'}
REPO = 'https://github.com/Drjeey/Lumi-Island'
DOC_PAGES = {'privacy': REPO + '/blob/main/PRIVACY.md', 'terms': REPO + '/blob/main/TERMS.md',
             'support': REPO + '/blob/main/SUPPORT.md', 'security': REPO + '/security/policy',
             'issues': REPO + '/issues'}


def ai_state(config):
    """Whether Lumi can chat yet, for the first-run offer and Settings' "Set up AI" banner."""
    name = providers.chosen(config)
    info = PROVIDERS[name]
    has_key = bool(credentials.get_api_key(name))
    # Claude's SDK can also use a signed-in profile, so a missing key doesn't prove it won't work
    ready = (not info['needs_key']) or has_key or name == 'claude'
    return {'ready': ready, 'provider': name, 'label': info['label'], 'needs_key': info['needs_key'], 'has_key': has_key,
            'key_url': name in KEY_PAGES}


def _local_server_running(url):
    """True if something is listening where the custom server address points (Ollama's default is localhost:11434),
    False if nothing is, and None for a server on another computer, which isn't probed."""
    import socket
    from urllib.parse import urlsplit
    try:
        parts = urlsplit(url or '')
        host, port = parts.hostname, parts.port or (443 if parts.scheme == 'https' else 80)
        if not host:
            return False
        if not providers.is_loopback(host):
            return None
        with socket.create_connection((host, port), timeout=0.4):
            return True
    except (OSError, ValueError):
        return False


def _whom(config, provider):
    """Where typed and spoken words go, for the privacy notice."""
    if provider == 'custom':
        return providers.describe_custom_url(config.get('custom_url'))
    return PROVIDERS[provider]['label']


def _voice_destinations(config, provider):
    """Everyone standard voice sends something to. The notice is shown again whenever this changes."""
    return '|'.join(['google-speech', _whom(config, provider),
                     'microsoft-voice' if config.get('voice_engine') == 'natural' else 'windows-voice'])

class IslandAPI:
    """Methods the island page can call. Underscore names keep pywebview from listing (and recursively scanning) them;
    lumi/bridge.py is what stops the page from calling them anyway."""

    def __init__(self, controller):
        self._ctrl = controller

    # --- startup ---
    def init(self):
        c = self._ctrl
        reached = bond.award(c.config, 'visit')  # counted before prefs, so a new unlock is already in them
        return {'bond_up': reached, 'prefs': c.prefs(), 'onboarding': not c.config.get('onboarding_done'), 'media': c.media.state, 'deadlines': deadlines.load(), 'agents': c.agents.state(), 'permission_requests': c.permissions.state(),
                'hotkey_error': c.hotkey_error, 'greeting': self._daily_greeting(), 'snack': c.config.get('snack', ''),
                'guides': self._guides_state(), 'offer_ai': self._offer_ai_setup()}

    # --- snacks and the daily check-in ---
    def feed(self):
        """You gave Lumi the waiting snack."""
        c = self._ctrl.config
        snack = c.get('snack', '')
        if snack:
            c['snack'] = ''
            c.save()
        return snack

    def checkin_due(self):
        c = self._ctrl.config
        return bool(c.get('checkin', True)) and c.get('last_checkin') != datetime.now().date().isoformat()

    def checkin_asked(self):
        self._ctrl.config['last_checkin'] = datetime.now().date().isoformat()
        self._ctrl.config.save()

    def played(self):
        """You petted, tickled or squished Lumi (counted a few times a day at most)."""
        self._ctrl.award('play')

    def _offer_ai_setup(self):
        # Lumi offers to help set up chatting once, when there's no AI behind it yet; asking counts, answered or not
        c = self._ctrl.config
        if c.get('ai_setup_offered') or ai_state(c)['ready']:
            return False
        c['ai_setup_offered'] = True
        c.save()
        return True

    # --- guides ---
    def _guides_state(self):
        c = self._ctrl.config
        return {'seen': list(c.get('guides_seen') or [])}

    def mark_guide(self, guide_id, what):
        """Remembers that a guide was finished."""
        key = {'seen': 'guides_seen'}.get(what)
        if guide_id not in GUIDE_IDS or not key:
            return None
        c = self._ctrl.config
        done = [g for g in (c.get(key) or []) if g in GUIDE_IDS]
        if guide_id not in done:
            c[key] = done + [guide_id]
            c.save()
        return self._guides_state()

    def _daily_greeting(self):
        # Lumi says hello once a day, the first time the island loads
        today = datetime.now()
        if self._ctrl.config.get('last_greeting') == today.date().isoformat():
            return None
        self._ctrl.config['last_greeting'] = today.date().isoformat()
        self._ctrl.config.save()
        if (today.month, today.day) == (12, 25) and self._ctrl.config.get('seasonal_skins'):
            return 'Merry Christmas'  # the page gives this one its own moment
        return 'Good morning' if today.hour < 12 else 'Good afternoon' if today.hour < 18 else 'Good evening'

    def finish_onboarding(self):
        self._ctrl.config['onboarding_done'] = True
        self._ctrl.config['last_checkin'] = datetime.now().date().isoformat()  # not on the first day
        self._ctrl.config.save()

    # --- window plumbing ---
    def set_hit_areas(self, shapes, page_width, content_height=0, seq=None):
        return self._ctrl.update_hit_areas(shapes, page_width, content_height, seq)
    def track_pointer(self, on): self._ctrl.set_pointer_tracking(bool(on))
    def activity_snapshot(self): return self._ctrl.activity.snapshot()
    def cancel_run(self): return self._ctrl.cancel_run()
    def watch_stats(self, on): self._ctrl.set_stats_watching(bool(on))

    # --- panels ---
    def open_dashboard(self): self._ctrl.push('dashboard', dict(SystemHelpers.get_stats(), today=self._ctrl.focus.today()))
    def open_menu(self): self._ctrl.push('menu', {})
    def open_music(self): self._ctrl.push('music', self._ctrl.media.state)
    def open_focus(self): self._ctrl.push('focus', self._ctrl.focus.state())
    def open_notes(self):
        self._ctrl.push('notes', {'note': notes.read()})
    def open_chat(self):
        chat = self._ctrl._chat
        self._ctrl.push('chat', {'messages': chat.messages if chat else []})
    def open_agents(self, agent=None, prompt='', session_id=None):
        state=self._ctrl.agents.state()
        selected=next((s for s in state['sessions'] if s['id']==session_id),None)
        self._ctrl.push('agents_panel', dict(state, pick=selected['agent'] if selected else agent, prompt=prompt, selected_session=session_id))
    def open_command_bar(self): self._ctrl.open_command_bar()
    def command_closed(self): self._ctrl.restore_foreground()
    def open_settings(self, page=None): self._ctrl.open_settings(page if page in ('general', 'lumi', 'ai', 'guides', 'about') else None)
    def open_tools(self): self._ctrl.open_tools()
    def start_quiz(self, text):
        self._ctrl.start_quiz(str(text)[:40000])
    def open_email(self):
        self._ctrl.open_tools_page('email')
    def open_deadlines(self):
        self._ctrl.open_tools_page('deadlines')
    def open_tools_text(self, text):
        self._ctrl.open_tools(str(text)[:20000], self._ctrl.quick_tools()._target)
    def quick(self, method, *args):
        """The island's quick actions. Only these Tools methods, each with its own checks and {ok, value} answer."""
        if method not in ('text_help', 'image_help', 'drop_file', 'copy', 'insert_dictation', 'meetings', 'join_meeting', 'remove_deadline', 'make_quiz',
                          'recall_start', 'recall_card', 'recall_mark', 'recall_remove',
                          'google_status', 'unread_mail', 'open_google'):
            return {'ok': False, 'error': 'Unknown action.'}
        tools = self._ctrl.quick_tools()
        result = getattr(tools, method)(*args)
        if method == 'drop_file' and result.get('ok'):
            result['value']['provider'] = tools.destination()
            result['value']['ai'] = ai_state(self._ctrl.config)['ready']
        return result
    def open_tools_file(self,name,encoded):
        was_open=self._ctrl.app_window is not None
        self._ctrl.open_app()
        result=self._ctrl._app_api.drop_file(name,encoded)
        if result.get('ok'):
            self._ctrl._app_api._initial_file=result['value']
            if was_open:self._ctrl.app_window.evaluate_js('window.receiveFile && window.receiveFile('+__import__('json').dumps(result['value'])+')')
        return result
    def hide_for(self, minutes): self._ctrl.hide_for(float(minutes))
    def quit(self): self._ctrl.quit()

    # --- actions ---
    def reminder_done(self, ident):
        return self._answer_reminder(self._ctrl.reminders.complete, ident)
    def reminder_snooze(self, ident):
        return self._answer_reminder(self._ctrl.reminders.snooze, ident)
    def _answer_reminder(self, act, ident):
        try:
            return {'ok': act(str(ident))}
        except OSError as e:
            print(f"Reminder Save Error: {e}")
            return {'ok': False}  # it's still due, so it comes back
    def save_note(self, text):
        """Returns {'ok': True} only once the note is on disk; the panel shows Saved or Couldn't save from this."""
        try:
            notes.save(str(text))
            return {'ok': True}
        except OSError as e:
            print(f"Note Save Error: {e}")
            return {'ok': False}
    def scroll(self, delta):
        if not self._ctrl.config.get('scroll_volume', True):
            return None
        return Volume.change(-1 if delta > 0 else 1)
    def media(self, action):
        """The music panel's buttons: its middle button is a play/pause toggle, shown with the right icon."""
        if action in ('toggle', 'play', 'pause', 'next', 'prev'):
            threading.Thread(target=self._ctrl.media.control, args=(action,), daemon=True).start()
    def start_focus(self, minutes): self._ctrl.focus.start(int(minutes))
    def start_break(self, minutes=5): self._ctrl.focus.start(int(minutes), kind='break')
    def stop_focus(self): self._ctrl.focus.stop()
    def toggle_focus_pause(self): self._ctrl.focus.toggle_pause()
    def stop_weekly_summaries(self): self._ctrl.apply_setting('weekly_summary', False)

    # --- Lumi ---
    def start_listening(self):
        c = self._ctrl
        provider = providers.chosen(c.config)
        # Live voice is Gemini Live; with any other provider the mic uses standard voice
        live = c.config.get('voice_mode') == 'live' and PROVIDERS[provider]['live']
        seen_key = 'live_notice_seen' if live else 'voice_notice_seen'
        # Live voice only ever goes to Gemini; standard voice goes to whoever Settings picks now
        destinations = 'gemini-live' if live else _voice_destinations(c.config, provider)
        if c.config.get(seen_key) != destinations:
            # First use, or someone new would get your voice or words: say where before the mic ever opens
            c.config[seen_key] = destinations
            c.config.save()
            spoken = NATURAL_VOICE_NOTICE if c.config.get('voice_engine') == 'natural' else ''
            notice = LIVE_VOICE_NOTICE if live else VOICE_NOTICE.format(provider=_whom(c.config, provider), spoken=spoken)
            c.push('idle', {'status': 'notice', 'text': notice})
            return
        if live:
            c.live().toggle()
        else:
            threading.Thread(target=c.chat().listen_and_respond, daemon=True).start()

    def speech_done(self, speech_id):
        """The page finished playing (or couldn't play) Lumi's natural voice."""
        chat = self._ctrl._chat
        if chat: chat.speech_done(speech_id)

    def ask(self, text):
        """Typed chat: returns {'reply': ...} or {'error': ...}; Lumi may act on the island before replying."""
        return self._ctrl.chat().ask(text)

    # --- Claude Code and Codex ---
    def run_agent(self, agent, prompt, cwd, mode='read', continue_id=None, confirmed=False):
        """Returns {'ok': True}, {'error': ...}, or {'confirm': True} when an edit run in a new folder needs a yes
        first. continue_id: the island session to continue, for a reply."""
        error = self._ctrl.agents.run(agent, prompt, cwd, 'edit' if mode == 'edit' else 'read',
                                      continue_id=str(continue_id) if continue_id else None, confirmed=confirmed is True)
        if error == 'CONFIRM_EDIT':
            return {'ok': False, 'confirm': True}
        return {'ok': error is None, 'error': error}
    def show_agent_chat(self, session_id):
        """Opens File Explorer at the file the agent saved the chat to."""
        path = self._ctrl.agents.chat_file(session_id)
        if not path:
            return {'error': "Couldn't find where that chat was saved."}
        subprocess.Popen(['explorer', f'/select,{path}'])
        return {'ok': True}
    def copy_agent_resume(self, session_id):
        """Copies the command that picks the chat up in a terminal."""
        command = self._ctrl.agents.resume_command(session_id)
        if not command:
            return {'error': "That chat has no id to resume yet."}
        _copy_to_clipboard(command)
        return {'ok': True, 'command': command}
    def stop_agent(self): return self._ctrl.agents.stop()
    def decide_permission(self, request_id, decision):
        return {'ok': self._ctrl.permissions.decide(request_id, decision)}
    def answer_permission(self,request_id,answers):
        return {'ok':self._ctrl.permissions.answer(request_id,answers)}
    def choose_folder(self):
        start = self._ctrl.config.get('agent_cwd') or str(Path.home())
        picked = self._ctrl.window.create_file_dialog(webview.FOLDER_DIALOG, directory=start)
        return picked[0] if picked else None

    # --- command bar ---
    def _reminder_results(self, query, word, rest):
        """"remind 20m stretch" offers to set it; "reminders" lists what's waiting, each one ready to cancel."""
        help_row = {'kind': 'command', 'id': 'remind_help', 'title': REMIND_EXAMPLE, 'glyph': 'hourglass'}
        if not rest or (word != 'remind' and rest.lower() in ('me', 'list')):
            rows = [{'kind': 'command', 'id': 'cancel_reminder', 'arg': i['id'], 'glyph': 'close',
                     'title': f"Cancel: {i['text']} · {reminders.describe(datetime.fromtimestamp(i['due']))}"}
                    for i in self._ctrl.reminders.pending()[:6]]
            return rows + [help_row]
        found = reminders.parse(rest)
        asking = bond.named('Ask Lumi', self._ctrl.config)
        others = [{'kind': 'ask', 'id': 'ask', 'arg': query, 'title': f'{asking} "{query}"', 'glyph': 'lumi'},
                  {'kind': 'web', 'id': 'web', 'arg': query, 'title': f'Search the web for "{query}"', 'glyph': 'globe'}]
        if not found:
            return [help_row] + others
        due, text = found
        return [{'kind': 'command', 'id': 'remind', 'arg': rest, 'glyph': 'hourglass',
                 'title': f'Set reminder · {reminders.describe(due)} · {text}'}] + others

    def _deadline_results(self, rest):
        """"due Friday biology essay" offers to save it; "due" alone shows the list."""
        show = {'kind': 'command', 'id': 'due', 'title': 'Show your deadlines', 'glyph': 'hourglass'}
        if not rest:
            return [show, {'kind': 'command', 'id': 'deadline_help', 'title': deadlines.EXAMPLE, 'glyph': 'hourglass'}]
        found = deadlines.parse(rest)
        if not found:
            return [{'kind': 'command', 'id': 'deadline_help', 'title': deadlines.EXAMPLE, 'glyph': 'hourglass'}, show]
        day, title = found
        return [{'kind': 'command', 'id': 'add_deadline', 'arg': rest, 'glyph': 'hourglass',
                 'title': f"Add deadline · {title} · {day.strftime('%a')} {day.day} {day.strftime('%b')}, {deadlines.describe(day)}"}]

    def search(self, query):
        q = query.strip()
        if not q:
            return {'pins': self._ctrl.apps.pins(), 'results': []}
        results = []
        if re.match(r'^[\d(+-]',q):
            try:
                from .practical import convert
                value=convert(q)
                results.append({'kind':'command','id':'copy_result','arg':value,'title':value+' · Copy','glyph':'settings'})
            except Exception:pass
        first, _, rest = q.partition(' ')
        if first.lower() in GUIDE_WORDS and (first.lower() != 'help' or not rest):
            # "guide", "guide focus", "tour agents", "help": Lumi's guides (help with more words is a question)
            found = guide_results(rest)
            if found:
                return {'pins': [], 'results': [dict(r, title=bond.named(r['title'], self._ctrl.config)) for r in found]}
        if first.lower() in DEADLINE_WORDS:
            return {'pins': [], 'results': self._deadline_results(rest.strip())}
        if first.lower() in REMINDER_WORDS:
            return {'pins': [], 'results': self._reminder_results(q, first.lower(), rest.strip())}
        for word, title, icon in COMMANDS:
            if not word.startswith(first.lower()) or (rest and first.lower() != word):
                continue
            if word == 'focus':
                if rest and not rest.isdigit():
                    continue  # "focus abc" isn't a length
                minutes = max(1, min(240, int(rest))) if rest else 25
                if self._ctrl.focus.active:
                    results.append({'kind': 'command', 'id': 'stop_focus', 'title': 'Stop focus', 'glyph': icon})
                else:
                    results.append({'kind': 'command', 'id': 'focus', 'arg': minutes, 'title': f'Start focus · {minutes} min', 'glyph': icon})
            elif word in AGENTS:
                if rest:
                    results.append({'kind': 'command', 'id': 'agent', 'arg': {'agent': word, 'prompt': rest},
                                    'title': f'Ask {AGENTS[word]}: "{rest}"', 'glyph': icon})
                else:
                    results.append({'kind': 'command', 'id': 'agents', 'arg': {'agent': word}, 'title': title, 'glyph': icon})
            elif word == 'note':
                if rest:
                    results.append({'kind': 'command', 'id': 'note', 'arg': rest, 'title': f'Add "{rest}" to your note', 'glyph': icon})
                else:
                    results.append({'kind': 'command', 'id': 'open_note', 'title': 'Open your note', 'glyph': icon})
            elif not rest:
                results.append({'kind': 'command', 'id': word, 'title': title, 'glyph': icon})
        for r in results:
            if r['kind'] == 'command' and r['id'] in ('chat', 'talk', 'card'):  # fixed titles that name Lumi
                r['title'] = bond.named(r['title'], self._ctrl.config)
        seen = set()
        results = [r for r in results if not (r['title'] in seen or seen.add(r['title']))]
        if not rest or not results:
            results += [{'kind': 'app', 'id': a['id'], 'title': a['name'], 'icon': a['icon']} for a in self._ctrl.apps.search(q)]
        # Asking Lumi is offered first for questions, otherwise just above the web search
        asking = bond.named('Ask Lumi', self._ctrl.config)  # the question itself is left as typed
        ask = {'kind': 'ask', 'id': 'ask', 'arg': q, 'title': f'{asking} "{q}"', 'glyph': 'lumi'}
        looks_like_question = q.endswith('?') or first.lower() in QUESTION_WORDS or (len(q.split()) >= 4 and not results)
        web = {'kind': 'web', 'id': 'web', 'arg': q, 'title': f'Search the web for "{q}"', 'glyph': 'globe'}
        if looks_like_question:
            return {'pins': [], 'results': [ask] + results[:4] + [web]}
        return {'pins': [], 'results': results[:4] + [ask, web]}

    def run(self, item):
        """Runs a command-bar result; returns a short confirmation for the island, or None."""
        c = self._ctrl
        kind, ident, arg = item.get('kind'), item.get('id'), item.get('arg')
        try:
            if kind == 'app':
                c.apps.launch(ident)
                return f'Opening {item.get("title", "app")}'
            if kind == 'web':
                os.startfile('https://www.google.com/search?q=' + quote_plus(str(arg)))
                return 'Searching the web'
            if ident == 'focus':
                minutes = int(arg or 25)
                c.focus.start(minutes)
                return f'Focus started · {minutes} min'  # a short confirmation, then the countdown shows
            if ident == 'tools': threading.Timer(.3,c.open_tools).start(); return None
            if ident == 'usage': threading.Timer(.3, c.show_usage).start(); return None
            if ident == 'meeting': threading.Timer(.3, lambda: c.push('quick_meeting', {})).start(); return None
            if ident == 'email': threading.Timer(.3, lambda: c.push('quick_mail', {})).start(); return None
            if ident == 'quiz': threading.Timer(.3, c.start_quiz).start(); return None
            if ident == 'due': threading.Timer(.3, c.show_deadlines).start(); return None
            if ident == 'deadline_help': return deadlines.EXAMPLE
            if ident == 'add_deadline':
                found = deadlines.parse(str(arg))
                if not found:
                    return deadlines.EXAMPLE
                try:
                    deadlines.add(found[1], found[0])
                except (OSError, ValueError) as e:
                    print(f"Deadline Save Error: {e}")
                    return "Couldn't save the deadline"
                c.refresh_deadlines()
                return f'Deadline saved · {deadlines.describe(found[0])}'
            if ident == 'copy_result': _copy_to_clipboard(str(arg)[:1000]); return 'Copied result'
            if ident == 'stop_focus': c.focus.stop(); return 'Focus stopped'
            if ident == 'break': c.focus.start(5, kind='break'); return 'Break started · 5 min'
            if ident == 'dashboard': threading.Timer(0.3, self.open_dashboard).start(); return None
            if ident == 'note':
                try:
                    c.push('note_added', {'note': notes.append(str(arg)), 'line': str(arg)})
                except OSError as e:
                    print(f"Note Save Error: {e}")
                    return "Couldn't save to your note"
                return 'Added to your note'
            if ident == 'remind':
                found = reminders.parse(str(arg)) if arg else None  # read again now: "in 20 minutes" counts from Enter
                if not found:
                    return REMIND_EXAMPLE
                try:
                    c.reminders.add(found[1], found[0])
                except ValueError as e:
                    return str(e)
                except OSError as e:
                    print(f"Reminder Save Error: {e}")
                    return "Couldn't save the reminder"
                return f'Reminder set for {reminders.describe(found[0])}'
            if ident == 'remind_help': return REMIND_EXAMPLE
            if ident == 'reminders':
                waiting = c.reminders.pending()
                if not waiting:
                    return 'No reminders'
                return f"{len(waiting)} waiting. Next {reminders.describe(datetime.fromtimestamp(waiting[0]['due']))}"
            if ident == 'cancel_reminder':
                return 'Reminder cancelled' if c.reminders.remove(str(arg)) else 'That reminder is already gone'
            if ident == 'open_note': threading.Timer(0.3, self.open_notes).start(); return None
            if ident == 'chat': threading.Timer(0.3, self.open_chat).start(); return None
            if ident == 'guide' and arg in GUIDE_IDS: threading.Timer(0.4, c.push, args=('guide', {'id': arg})).start(); return None
            if ident == 'talk': threading.Timer(0.4, self.start_listening).start(); return None
            if ident == 'summary': threading.Timer(0.3, c.offer_weekly_summary, kwargs={'force': True}).start(); return None
            if ident in ('play', 'pause', 'next', 'previous'):
                action = 'prev' if ident == 'previous' else ident
                try:
                    return media_result(action, c.media.control(action))
                except ToolFailed as e:
                    return str(e)
            if ident == 'music': threading.Timer(0.3, self.open_music).start(); return None
            if ident == 'agent':
                # Straight to work in the last folder; with no folder yet, the panel opens with the task filled in
                cwd = c.config.get('agent_cwd')
                if cwd and Path(cwd).is_dir():  # Path('') is the current folder, so an empty setting must not get this far
                    error = c.agents.run(arg['agent'], arg['prompt'], cwd, 'read')  # edits are chosen in the panel, per task
                    if error != 'CONFIRM_EDIT':
                        return error or f'{AGENTS[arg["agent"]]} started'
                    # An edit run in a folder you haven't OK'd yet: the panel opens with the task, to confirm there
                threading.Timer(0.3, self.open_agents, kwargs=arg).start(); return None
            if ident == 'agents': threading.Timer(0.3, self.open_agents, kwargs=arg or {}).start(); return None
            if ident == 'settings': c.open_settings(); return None
            if ident == 'card': c.open_settings('lumi'); return None
            if ident == 'quit': threading.Timer(0.2, c.quit).start(); return None
        except Exception as e:
            print(f"Command Error: {e}")
            return "That didn't work"
        return None


# What Settings can try out on Lumi (name -> label shown on the island)
PREVIEWS = {
    'excited': 'Excited', 'relaxed': 'Relaxed', 'shocked': 'Shocked', 'confused': 'Confused',
    'disappointed': 'Disappointed', 'frustrated': 'Frustrated', 'embarrassed': 'Embarrassed',
    'proud': 'Proud', 'confident': 'Confident', 'affectionate': 'Affectionate', 'playful': 'Playful',
    'mischievous': 'Mischievous', 'sleeping': 'Sleeping', 'dreaming': 'Dreaming', 'waking': 'Waking',
    'stretch': 'Stretch', 'roll': 'A little roll',
    'greet': 'Greet', 'happy': 'Happy', 'giggle': 'Giggle', 'surprised': 'Surprised', 'shy': 'Shy', 'sad': 'Sad',
    'dizzy': 'Dizzy', 'yawn': 'Yawn', 'notice': 'Notice', 'success': 'Done', 'nod': 'Nod', 'reconsider': 'Rethink',
    'puzzled': 'Puzzled', 'celebrate': 'Celebrate',
    'listening': 'Listening', 'thinking': 'Thinking', 'checking': 'Checking', 'working': 'Working', 'replying': 'Replying',
    'speaking': 'Speaking', 'waiting': 'Waiting',
    'dance': 'Dancing', 'music': 'Music', 'focus': 'Focus', 'break': 'Break', 'sleepy': 'Sleepy', 'coding': 'Coding',
    'wink': 'Wink', 'twirl': 'Twirl', 'love': 'Hearts',
    'shield': 'Covering its eyes', 'curious': 'Watching a download', 'umbrella': 'Umbrella', 'mug': 'Morning mug',
    'headphones': 'Headphones',
    'snowfall': 'Snowfall', 'present': 'Present', 'jingle': 'Jingle', 'brrr': 'Brrr', 'merry': 'Merry Christmas',
}

# Mobile money numbers for "Support Lumi" in Settings > About (also in README.md)
SUPPORT_NUMBERS = {'kenya': '+254707582239', 'uganda': '+256752634420'}


def _copy_to_clipboard(text):
    import win32clipboard
    win32clipboard.OpenClipboard()
    try:
        win32clipboard.EmptyClipboard()
        win32clipboard.SetClipboardText(text, win32clipboard.CF_UNICODETEXT)
    finally:
        win32clipboard.CloseClipboard()


class SettingsAPI:
    """Methods the settings window can call. The API key can be saved or removed, but never read back
    (lumi/bridge.py refuses calls into self._ctrl, where the provider and its key live)."""

    def __init__(self, controller):
        self._ctrl = controller

    def agent_usage(self):
        from .usage import state
        return state()

    def claude_usage_setup(self):
        from .permissions import hook_command
        launch = hook_command()
        args = [('--claude-usage-statusline' if arg == '--claude-permission-hook' else arg) for arg in launch['args']]
        import json
        # Status lines use a shell; forward slashes also survive Git Bash on Windows.
        command = subprocess.list2cmdline([part.replace('\\', '/') for part in [launch['command']] + args])
        return {'snippet': json.dumps({'statusLine': {'type': 'command', 'command': command}}, indent=2)}

    def claude_permission_preview(self):
        return permissions.settings_preview()

    def enable_claude_permissions(self, fingerprint):
        result = permissions.install_hook(expected_fingerprint=fingerprint)
        if result.get('ok'):
            self._ctrl.apply_setting('claude_permissions', True)
        return result

    def disable_claude_permissions(self):
        self._ctrl.apply_setting('claude_permissions', False)
        return {'ok': True}

    def claude_removal_preview(self):
        return permissions.removal_preview()

    def remove_claude_hook(self, fingerprint):
        result = permissions.remove_hook(expected_fingerprint=fingerprint)
        if result.get('ok'):
            self._ctrl.apply_setting('claude_permissions', False)
        return result

    def copy_support_number(self, country):
        """Copies one of the fixed support numbers (the page can't put any other text on the clipboard)."""
        number = SUPPORT_NUMBERS.get(country)
        if not number:
            return {'ok': False, 'error': 'Unknown number.'}
        try:
            _copy_to_clipboard(number)
        except Exception:
            return {'ok': False, 'error': f"Couldn't copy. The number is {number}"}
        return {'ok': True, 'number': number}

    def get(self):
        c = self._ctrl
        values = {k: c.config.get(k) for k in EDITABLE}
        # On only while the hook is really there: an uninstall or a hand edit may have taken it out
        values['claude_hook'] = permissions.has_hook()
        values['claude_permissions'] = bool(c.config.get('claude_permissions')) and values['claude_hook']
        keys = {name: {'set': credentials.has_stored_key(name), 'from_env': credentials.key_from_environment(name),
                       'env': credentials.ENVIRONMENT.get(name)} for name in PROVIDERS}
        return {'values': values, 'monitors': c.monitor_names(), 'hotkey_error': c.hotkey_error, 'colors': LUMI_COLORS,
                'skins': SKINS, 'voices': VOICES, 'providers': PROVIDERS, 'keys': keys, 'friendship': self.friendship(),
                'data_dir': str(DATA_DIR)}

    def set(self, key, value):
        if key not in EDITABLE:
            return {'ok': False, 'error': 'Unknown setting.'}
        try:
            if EDITABLE[key] is bool and not isinstance(value, bool):
                raise ValueError(value)  # bool('false') would be True
            value = EDITABLE[key](value)
        except (TypeError, ValueError):
            return {'ok': False, 'error': 'That value isn\'t valid.'}
        if key == 'hotkey':
            # " ctrl + alt + k " -> "Ctrl+Alt+K"
            parts = [p.strip() for p in value.split('+') if p.strip()]
            value = '+'.join(p.upper() if len(p) == 1 else p.capitalize() for p in parts)
        if isinstance(value, str):
            value = value.strip()
        error = self._ctrl.apply_setting(key, value)
        return {'ok': error is None, 'error': error}

    def friendship(self):
        """Your bond with Lumi and everything Settings needs to show about it."""
        c = self._ctrl.config
        return {'bond': bond.state(c), 'levels': list(bond.LEVELS), 'accessories': bond.ACCESSORIES, 'moves': bond.MOVES,
                'personalities': {k: v['label'] for k, v in bond.PERSONALITIES.items()},
                'pet_name': bond.clean_name(c.get('pet_name')) or bond.DEFAULT_NAME,
                'personality': bond.personality(c), 'accessory': bond.worn_accessory(c)}

    def card_data(self):
        """The numbers on the share card: your Lumi's name and friendship, and your focus streak and totals."""
        c = self._ctrl
        friendship = bond.state(c.config)
        week = c.focus.week_summary(0)
        return {'name': bond.clean_name(c.config.get('pet_name')) or bond.DEFAULT_NAME, 'level': friendship['level'],
                'level_name': friendship['name'], 'streak': c.focus.streak(), 'week': week['minutes'],
                'total': c.focus.totals()['minutes'], 'sessions': c.focus.totals()['sessions'],
                'skin': c.active_skin(), 'accessory': bond.worn_accessory(c.config)}

    def save_card(self, data_url):
        """Saves the card to Pictures\\Lumi Island and shows it in File Explorer."""
        try:
            path = save_card_picture(data_url, known_folder(PICTURES_ID, 'Pictures') / 'Lumi Island')
        except ValueError:
            return {'ok': False, 'error': "That picture couldn't be saved."}
        except OSError as e:
            print(f"Card Save Error: {e}")
            return {'ok': False, 'error': "Couldn't write to your Pictures folder."}
        subprocess.Popen(['explorer', f'/select,{path}'])
        return {'ok': True, 'name': path.name}

    def weather_status(self):
        w = self._ctrl.weather
        town = self._ctrl.config.get('weather_city') or ''
        return {'town': town, 'checking': town != (w.checked_town or ''), 'place': w.place,
                'raining': w.raining, 'error': w.error}

    def ai_status(self):
        """Is there an AI behind Lumi yet? Drives the "Set up AI" banner; also says whether a local server is running."""
        c = self._ctrl.config
        state = ai_state(c)
        if state['provider'] == 'custom':
            state['server_running'] = _local_server_running(c.get('custom_url'))
        return state

    def open_doc(self, which):
        """Opens one of Lumi's own pages on GitHub (privacy, terms, ...). Only addresses from DOC_PAGES."""
        url = DOC_PAGES.get(which)
        if not url:
            return {'ok': False}
        os.startfile(url)
        return {'ok': True}

    def open_key_page(self, which):
        """Opens the page where you get a key (or download Ollama). Only addresses from KEY_PAGES, never one from the page."""
        url = KEY_PAGES.get(which)
        if not url:
            return {'ok': False}
        os.startfile(url)
        return {'ok': True}

    def use_local_model(self):
        """Points Lumi at a model on this PC (Ollama's address unless you've set your own), which needs no key."""
        error = self._ctrl.apply_setting('ai_provider', 'custom')
        if not error and not self._ctrl.config.get('custom_url'):
            error = self._ctrl.apply_setting('custom_url', 'http://localhost:11434/v1')
        return {'ok': error is None, 'error': error, 'server_running': _local_server_running(self._ctrl.config.get('custom_url'))}

    def set_api_key(self, value, provider='gemini'):
        if provider not in PROVIDERS:
            return {'ok': False, 'error': 'Unknown provider.'}
        error = credentials.set_api_key(str(value or '').strip(), provider)
        if not error:
            self._ctrl.reset_chat()
        return {'ok': error is None, 'error': error}

    def replay_tour(self): self._ctrl.push('onboard', {})
    def guides(self):
        seen = set(self._ctrl.config.get('guides_seen') or [])
        return [{'id': g[0], 'title': g[1], 'seen': g[0] in seen} for g in GUIDES]
    def start_guide(self, guide_id):
        if guide_id in GUIDE_IDS:
            self._ctrl.push('guide', {'id': guide_id})

    def test_voice(self):
        """Says a line in the chosen voice, so you can hear it from Settings."""
        line = bond.named("Hi, I'm Lumi. This is how I sound.", self._ctrl.config)
        threading.Thread(target=lambda: self._ctrl.chat().speak(line), daemon=True).start()

    def preview(self, name):
        """Plays a reaction, working state or mood on the real Lumi for a few seconds."""
        if name not in PREVIEWS:
            return {'ok': False, 'error': 'Unknown reaction.'}
        if name in bond.MOVES and name not in bond.state(self._ctrl.config)['moves']:
            return {'ok': False, 'error': "That move isn't unlocked yet."}
        self._ctrl.push('preview', {'name': name, 'label': PREVIEWS[name]})
        return {'ok': True}
    def close(self): self._ctrl.close_settings()
