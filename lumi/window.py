import ctypes
import json
import math
import mimetypes
import shutil
import sys
import tempfile
import threading
import time
import winreg
from ctypes import wintypes
from datetime import date
from pathlib import Path

import webview

from . import bond, bridge, providers, weather
from .api import IslandAPI, ai_state
from .activity import ActivityBus
from .agents import AgentManager
from .permissions import PermissionBridge
from .providers import PROVIDERS
from .speech import VOICES
from .apps import AppIndex
from .credentials import migrate_from_config
from .focus import FocusManager
from . import deadlines, notes, quiz
from .config import (AUTO_START_NAME, ENTRY_SCRIPT, FROZEN, HIT_COLOR, ICON_PATH, REMINDERS_PATH, MIN_HEIGHT, STORAGE_PATH, TRANSPARENT_KEY,
                     LUMI_COLORS, SKINS, WINDOW_TITLE, WINDOW_WIDTH, Config, is_christmas, seasonal_skin)
from .clipboard import ClipboardHistory
from .hotkey import GlobalHotkey
from .media import MediaWatcher
from .notifications import NotificationCentre, WindowsNotifications, clean_clock
from .pcwatch import PcWatcher
from .pads import Pads
from .phone_link import PhoneLink
from .reminders import Reminders
from .system import MONITORINFO, BatteryWatch, SystemHelpers, Volume, battery_saver_on, list_monitors

SWP_NOSIZE, SWP_NOMOVE, SWP_NOZORDER, SWP_NOACTIVATE = 0x1, 0x2, 0x4, 0x10
# A private copy of user32: declaring argument types on the shared ctypes.windll.user32 would change
# them for pywebview too, and break its own calls (dragging the window, for one)
user32 = ctypes.WinDLL('user32')
user32.GetForegroundWindow.restype = ctypes.c_void_p
user32.SetForegroundWindow.argtypes = [ctypes.c_void_p]
user32.SetWindowPos.argtypes = [ctypes.c_void_p, ctypes.c_void_p, ctypes.c_int, ctypes.c_int, ctypes.c_int, ctypes.c_int, ctypes.c_uint]
user32.GetWindowRect.argtypes = [ctypes.c_void_p, ctypes.POINTER(wintypes.RECT)]
user32.ShowWindow.argtypes = [ctypes.c_void_p, ctypes.c_int]
user32.IsWindow.argtypes = [ctypes.c_void_p]
user32.MonitorFromWindow.restype = ctypes.c_void_p
user32.MonitorFromWindow.argtypes = [ctypes.c_void_p, wintypes.DWORD]
user32.IsZoomed.argtypes = [ctypes.c_void_p]
user32.GetClassNameW.argtypes = [ctypes.c_void_p, ctypes.c_wchar_p, ctypes.c_int]
user32.GetMonitorInfoW.argtypes = [ctypes.c_void_p, ctypes.c_void_p]
user32.WindowFromPoint.restype = ctypes.c_void_p
user32.WindowFromPoint.argtypes = [wintypes.POINT]
user32.GetAncestor.restype = ctypes.c_void_p
user32.GetAncestor.argtypes = [ctypes.c_void_p, ctypes.c_uint]


# Settings that change who answers, or how: the conversation starts afresh when one changes
AI_KEYS = ('ai_provider', 'gemini_model', 'gemini_backup_model', 'claude_model', 'openai_model', 'custom_model', 'custom_url',
           'live_model', 'voice_mode')

class IslandController:
    def __init__(self):
        self.config = Config()
        self.window = None
        self._hwnd = None  # set once the window is shown
        self._keyed_out = False  # the see-through background is set up (see _key_out_background)
        self._backdrop_guard = None
        self._scale = None  # physical pixels per CSS pixel, learned from the page
        self._paint_waiters = []  # calls waiting for their click area to be on screen
        self._hit_seq = 0  # number of the newest click-area update from the page
        self._pending_paint = None  # the newest click areas still to be painted
        self._paint_queued = False
        self._pointer_tracking = threading.Event()  # set while a panel is open
        self._stats_watching = threading.Event()  # set while the dashboard is open
        self._gaze_wanted = threading.Event()  # set while Lumi's eyes are free to follow the cursor
        self._gaze_from = (0, 0)  # the middle of Lumi's face, in window pixels
        self._tray = None
        self.saver = False  # Windows' battery saver is on
        self._hidden_until = 0
        self._previous_foreground = None
        self._season_sent = None  # the skin and Christmas flag the page last heard about
        self._snap_timer = None
        self._shake = {'x': None, 'dir': 0, 'turns': [], 'quiet_until': 0.0}
        self.hotkey_error = None
        self.phone = PhoneLink(self)  # Lumi on your phone; does nothing until you pair one
        self.pads = Pads(self)  # phones as gamepads in Lumi's window
        self.api = IslandAPI(self)
        self.apps = AppIndex()
        self.media = MediaWatcher(lambda state: self.push('media', state))
        self.hotkey = GlobalHotkey(self.open_command_bar)
        self.focus = FocusManager(self.push)
        self.pc = PcWatcher(self.config, self.push)
        self.notices = NotificationCentre(self.config, self.push, lambda: self.focus.kind == 'focus' and not self.focus.paused)
        self.windows_notices = WindowsNotifications(self.config, self.notices)
        self.clips = ClipboardHistory(self.config, self.push)
        self._reminder_noted = None
        self.reminders = Reminders(REMINDERS_PATH, self._push_reminder)
        self.reminders.on_change = lambda: self.push('upcoming', {'items': self.reminders.upcoming()})
        self.weather = weather.Weather(self.config, lambda: self.push('prefs', self.prefs()))
        self.activity = ActivityBus(self.push)  # what Lumi is doing, as events for the page
        self.agents = AgentManager(self)  # Claude Code and Codex sessions, run here or followed
        self.permissions = PermissionBridge(self)
        self.app_window = None
        self._app_api = None
        self._quick = None
        self._selection_hotkey = GlobalHotkey(self._selected_text_tool)
        self._dictation_hotkey = GlobalHotkey(self._start_dictation_tool, self._stop_dictation_tool)
        self.voice_hotkey = GlobalHotkey(self._voice_key_down, self._voice_key_up)
        self._voice_down = None  # when the voice shortcut was pressed, while it is held
        self.focus.milestone_allowed = self._milestone_allowed
        self.focus.on_completed = self._focus_completed
        self._chat = None
        self._live = None
        self._chat_lock = threading.RLock()  # live() calls chat() while holding it

    # --- Lumi's conversation ---
    def chat(self):
        """The one conversation shared by voice and typed chat, created on first use."""
        with self._chat_lock:
            if self._chat is None:
                from .chat import ChatController
                self._chat = ChatController(self)
                self._chat.holding = lambda: self._voice_down is not None
            return self._chat

    def live(self):
        with self._chat_lock:
            if self._live is None:
                from .live import LiveVoice
                self._live = LiveVoice(self, self.chat())
            return self._live

    def cancel_run(self):
        """Esc or the stop button while Lumi is working: the run ends now (the page goes back to normal at once)
        and its work stops at the next safe point. Speech stops between words; a live session closes."""
        cancelled = self.activity.cancel()
        with self._chat_lock:
            if self._chat:
                self._chat.hush()
                self._chat.drop_session()
            if self._live and self._live.running: self._live.toggle()
        return cancelled

    def reset_chat(self):
        # The key or a model changed: end any live session and start the conversation afresh
        with self._chat_lock:
            if self._live and self._live.running: self._live.toggle()
            if self._chat: self._chat.close()
            self._chat = self._live = None

    # --- the voice shortcut: press it and speak, or hold it for as long as you speak ---
    HOLD_SECONDS = 0.45

    def _voice_key_down(self):
        if self.activity.current():  # Lumi is listening, thinking or talking: the shortcut interrupts it
            self.cancel_run()
            return
        self._voice_down = time.monotonic()
        self._hidden_until = 0
        self.api.start_listening()

    def _voice_key_up(self):
        pressed, self._voice_down = self._voice_down, None
        if pressed is not None and time.monotonic() - pressed >= self.HOLD_SECONDS and self._chat:
            self._chat.finish_recording()

    def _push_reminder(self, state, data):
        # The card shows it; the history remembers it once, however often the card has to be shown again
        if data['id'] != self._reminder_noted:
            self._reminder_noted = data['id']
            self.notices.post('Reminder', data['text'], data['when'], urgent=True, shown=True)
        self.push(state, data)

    # --- talking to the page ---
    def push(self, state, data=None):
        self.phone.noticed(state, data)
        if self.window:
            safe_json = json.dumps({'state': state, 'data': data or {}})
            self.window.evaluate_js(f"window.updateState && window.updateState({safe_json})")

    PREF_KEYS = ('motion', 'lumi_visible', 'lumi_layout', 'lumi_idle', 'scroll_volume', 'hotkey', 'lumi_color', 'celebrations',
                 'skin', 'seasonal_skins', 'sounds', 'sound_volume', 'island_priority',
                 'outfits', 'snacks', 'checkin', 'dash_tools', 'voice_hotkey')
    # Who your Lumi is: changing one sends the page its new prefs
    BOND_KEYS = ('pet_name', 'personality', 'accessory')

    def active_skin(self):
        """The skin Lumi wears today: a festive one when that's on and it's the season, otherwise the chosen one."""
        festive = seasonal_skin(date.today()) if self.config.get('seasonal_skins') else None
        chosen = self.config.get('skin')
        return festive or (chosen if chosen in SKINS else 'classic')

    def season(self):
        """What the page needs to know about festive dates: today's skin, and whether Christmas moments are on."""
        return self.active_skin(), bool(self.config.get('seasonal_skins')) and is_christmas(date.today())

    def prefs(self):
        values = {k: self.config.get(k) for k in self.PREF_KEYS}
        self._season_sent = values['skin'], values['christmas'] = self.season()
        values['lumi_hex'] = SKINS[values['skin']]['color'] or LUMI_COLORS.get(values['lumi_color'], LUMI_COLORS['cloud'])
        values['pet_name'] = bond.clean_name(self.config.get('pet_name')) or bond.DEFAULT_NAME
        values['personality'] = bond.personality(self.config)
        values['accessory'] = bond.worn_accessory(self.config)
        values['bond_moves'] = bond.state(self.config)['moves']
        values['raining'] = self.weather.raining
        values['lumi_visible'] = bool(values['lumi_visible']) and not self.phone.lumi_away
        return values

    def lumi_hopped(self, away):
        """Lumi went to the phone, or came back: there is only one Lumi."""
        if away:
            self.push('hop', {'away': True})
            gone = threading.Timer(0.5, lambda: self.push('prefs', self.prefs()))  # after the jump
            gone.daemon = True
            gone.start()
        else:
            self.push('prefs', self.prefs())
            self.push('hop', {'away': False})

    # --- your friendship with Lumi ---
    def award(self, kind):
        """Counts a moment together; a new level is shown on the island at once."""
        reached = bond.award(self.config, kind)
        if reached:
            self.push('prefs', self.prefs())
            self.push('bond_up', reached)

    def _focus_completed(self, minutes):
        self.award('focus')
        if not self.config.get('snacks', True):
            return
        snack = bond.snack_for(minutes, self.config.get('snack', ''))
        if snack:
            self.config['snack'] = snack
            self.config.save()
            self.push('snack', {'snack': snack})

    # --- milestones and the weekly summary ---
    def _milestone_allowed(self, key):
        # Each milestone is celebrated once, and only if celebrations are on
        if not self.config.get('celebrations', True) or key in self.config['milestones_shown']:
            return False
        self.config['milestones_shown'] = (self.config['milestones_shown'] + [key])[-50:]
        self.config.save()
        return True

    def offer_weekly_summary(self, force=False):
        """Once per week (or when asked), Lumi offers last week's focus recap."""
        this_week = self.focus.week_summary(0)['week']
        if not force and (not self.config.get('weekly_summary', True) or self.config.get('last_summary_week') == this_week):
            return
        last = self.focus.week_summary(1)
        if not force and last['sessions'] == 0 and last['minutes'] == 0:
            return  # nothing to recap
        self.config['last_summary_week'] = this_week
        self.config.save()
        self.push('summary', {'last_week': last, 'this_week': self.focus.week_summary(0), 'asked': force})

    # --- settings ---
    def apply_setting(self, key, value):
        """Saves one setting and applies it straight away; returns an error message or None."""
        if key == 'hotkey':
            error = self.hotkey.register(value)
            if error:
                self.hotkey.register(self.config['hotkey'])  # keep the old one working
                return error
            self.hotkey_error = None
        if key == 'voice_hotkey':
            problem = self.voice_hotkey.register(value) if value else self.voice_hotkey.unregister()
            if problem:
                if self.config.get('voice_hotkey'): self.voice_hotkey.register(self.config['voice_hotkey'])
                return problem
        if key in ('quiet_from', 'quiet_to'):
            value = clean_clock(value)
            if value is None: return 'Use a time such as 22:00.'
        if key == 'anchor' and value not in ('top_center', 'free'): return 'Unknown position.'
        if key == 'motion' and value not in ('system', 'full', 'subtle', 'off', 'reduced'): return 'Unknown motion setting.'
        if key == 'lumi_color' and value not in LUMI_COLORS: return 'Unknown colour.'
        if key == 'skin' and value not in SKINS: return 'Unknown skin.'
        if key == 'sound_volume' and not 0 <= value <= 100: return 'Choose a volume from 0 to 100.'
        if key == 'monitor' and value < 0: return 'Unknown display.'
        if key == 'lumi_layout' and value not in ('under', 'pill'): return 'Unknown choice.'
        if key == 'lumi_idle' and value not in ('peek', 'always'): return 'Unknown choice.'
        if key == 'island_priority' and value not in ('focus', 'agent'): return 'Unknown choice.'
        if key == 'voice_mode' and value not in ('standard', 'live'): return 'Unknown voice mode.'
        if key == 'voice_engine' and value not in ('natural', 'windows'): return 'Unknown voice.'
        if key == 'voice_name' and value not in VOICES: return 'Unknown voice.'
        if key == 'ai_provider' and value not in PROVIDERS: return 'Unknown provider.'
        if key in AI_KEYS and key.endswith('_model') and key != 'gemini_backup_model' and not value.strip():
            return 'Enter a model name.'
        if key == 'custom_url' and (problem := providers.check_custom_url(value)): return problem
        if key == 'weather_city':
            value = weather.clean_town(value)
            if value is None:
                return 'Enter a town name, up to 60 characters.'
        if key == 'personality' and value not in bond.PERSONALITIES: return 'Unknown personality.'
        if key == 'accessory' and value != 'none' and value not in bond.state(self.config)['accessories']:
            return "That isn't unlocked yet."
        if key == 'pet_name':
            value = bond.clean_name(value)
            if value is None:
                return f'Use up to {bond.NAME_MAX} letters, numbers, spaces, hyphens or apostrophes.'
        self.config[key] = value
        self.config.save()
        if key == 'auto_start': self._apply_auto_start()
        if key == 'tray_icon': self._on_window_thread(self._sync_tray)
        if key == 'clipboard_history': self.clips.refresh()
        if key == 'notify_windows': self.windows_notices.refresh()
        if key.startswith('quiet_') or key == 'notify_windows': self.notices.changed()
        if key in ('anchor', 'monitor'): self._snap()
        if key in AI_KEYS or key in ('pet_name', 'personality'): self.reset_chat()  # the chat is told who it is
        if key == 'agent_watch' and not value: self.agents.forget_watched()
        if key == 'claude_permissions':
            if value: self.permissions.start()
            else: self.permissions.stop()
        if key == 'weather_city': self.weather.refresh()
        if key in self.PREF_KEYS or key in self.BOND_KEYS: self.push('prefs', self.prefs())
        return None

    def open_app(self, page=None, initial='', target=None):
        """Opens the one Lumi window (tools and settings), on a page when asked; ui/app.html has the names."""
        from .app_api import AppAPI
        target = target or self._previous_foreground or user32.GetForegroundWindow()
        if self.app_window:
            self.app_window.show()
            self.app_window.restore()
            self._bring_app_forward()
            if initial:
                self.app_window.evaluate_js('window.receiveSelection && window.receiveSelection(' + json.dumps(initial) + ')')
            elif page:
                self.app_window.evaluate_js(f"window.showPage && window.showPage({json.dumps(page)})")
            return
        dark = _windows_uses_dark_theme()
        page = 'text' if initial else page
        self._app_api = AppAPI(self, target, initial)
        width, height = _fit_to_screen(1040, 740)
        self.app_window = webview.create_window(
            'Lumi Island', url='ui/app.html' + (f'#{page}' if page else ''), js_api=self._app_api,
            width=width, height=height, min_size=(min(640, width), min(520, height)), background_color='#17152A' if dark else '#FBF6EF')
        self.app_window.events.closed += self._app_closed
        self.app_window.events.shown += self._bring_app_forward

    def _bring_app_forward(self, *args):
        # A new window otherwise opens behind whatever app was in front
        try:
            user32.SetForegroundWindow(ctypes.c_void_p(self.app_window.native.Handle.ToInt64()))
        except Exception as e:
            print(f"Lumi Window Error: {e}")

    def _app_closed(self, *args):
        if self._app_api:
            self._app_api._dictation.stop()
        self.app_window = None
        self._app_api = None
        self.pads.closed()

    def play(self, game):
        """Your phone picked a game: open Lumi's window there (ui/app-pads.js asks what was wanted)."""
        self.open_app('home')
        if self.app_window:
            try: self.app_window.run_js('window.lumiPlay&&lumiPlay()')
            except Exception as e: print(f'Lumi Window Error: {e}')

    def close_settings(self):
        if self.app_window: self.app_window.destroy()

    def open_settings(self, page=None):
        self.open_app(page or 'general')

    def open_tools(self, initial='', target=None):
        self.open_app(None if initial else 'home', initial, target)

    # --- quick actions in the island ---
    def quick_tools(self):
        """The Tools methods behind the island's quick actions; no Tools window is needed."""
        if not self._quick:
            from .practical_api import PracticalAPI
            self._quick = PracticalAPI(self)
        return self._quick

    def show_usage(self):
        from .usage import state
        self.push('quick_usage', state())

    def start_quiz(self, text=None, source='your quick note'):
        """Offers a quiz in the island: recall cards stay on this PC; AI questions are sent only if you choose them."""
        text = notes.read() if text is None else text
        self.push('quick_quiz', {'text': text.strip()[:40000], 'source': source, 'shortest': quiz.SHORTEST,
                                 'ai': ai_state(self.config)['ready'], 'provider': self.quick_tools().destination()})

    def refresh_deadlines(self):
        self.push('deadlines', {'items': deadlines.load()})

    def show_deadlines(self):
        self.push('quick_deadlines', {'items': deadlines.load()})

    def open_tools_page(self, name):
        self.open_app(name)

    def _selected_text_tool(self):
        from .desktop_tools import selection
        tools = self.quick_tools()
        tools._target = user32.GetForegroundWindow()
        try:
            text = selection()
        except Exception as error:
            self.push('lumi_action', {'text': str(error)[:150]})
            return
        self.push('quick_selection', {'text': text, 'provider': tools.destination()})

    def _start_dictation_tool(self):
        tools = self.quick_tools()
        tools._target = user32.GetForegroundWindow()
        try:
            from . import microphone
            tools._dictation.start(microphone.device(self.config))
        except ValueError as error:
            self.push('quick_dictation', {'phase': 'error', 'error': str(error)[:200]})
            return
        self.push('quick_dictation', {'phase': 'recording'})

    def _stop_dictation_tool(self):
        tools = self.quick_tools()
        tools._dictation.stop()
        self.push('quick_dictation', {'phase': 'transcribing'})

        def transcribe():  # off the hotkey thread: recognition takes a few seconds
            answer = tools.stop_dictation()
            if answer['ok']:
                self.push('quick_dictation', {'phase': 'ready', 'text': answer['value']})
            else:
                self.push('quick_dictation', {'phase': 'error', 'error': answer['error']})

        threading.Thread(target=transcribe, daemon=True).start()

    def configure_tool_shortcuts(self,enabled):
        self._selection_hotkey.unregister();self._dictation_hotkey.unregister()
        if enabled:
            problem=self._selection_hotkey.register('Ctrl+Alt+L') or self._dictation_hotkey.register('Ctrl+Alt+D')
            if problem:
                self._selection_hotkey.unregister();self._dictation_hotkey.unregister()
                self.config['tool_shortcuts']=False;self.config.save()
                raise ValueError(problem)
        self.config['tool_shortcuts']=enabled;self.config.save()
        return 'Shortcuts enabled' if enabled else 'Shortcuts disabled'

    def monitor_names(self):
        names = []
        for i, m in enumerate(list_monitors()):
            label = f"Display {i + 1} · {m['width']}×{m['height']}"
            names.append(label + (' (main)' if m['primary'] else ''))
        return names

    def _apply_auto_start(self):
        run_key = r'Software\Microsoft\Windows\CurrentVersion\Run'
        try:
            with winreg.OpenKey(winreg.HKEY_CURRENT_USER, run_key, 0, winreg.KEY_SET_VALUE) as key:
                if self.config.get('auto_start'):
                    if FROZEN:
                        command = f'"{sys.executable}"'
                    else:
                        pythonw = Path(sys.executable).with_name('pythonw.exe')
                        exe = pythonw if pythonw.exists() else Path(sys.executable)
                        command = f'"{exe}" "{ENTRY_SCRIPT}"'
                    winreg.SetValueEx(key, AUTO_START_NAME, 0, winreg.REG_SZ, command)
                else:
                    try: winreg.DeleteValue(key, AUTO_START_NAME)
                    except FileNotFoundError: pass
        except OSError as e:
            print(f"Auto Start Error: {e}")

    @staticmethod
    def _cleanup_old_storage():
        # Older versions created a new island_lumi_<8 random chars> folder on every launch
        for old in Path(tempfile.gettempdir()).glob('island_lumi_*'):
            if old.is_dir() and len(old.name) == len('island_lumi_') + 8:
                shutil.rmtree(old, ignore_errors=True)

    # --- command bar ---
    def open_command_bar(self):
        # The hotkey lets this process take the foreground; remember who had it so Esc can give it back
        fg = user32.GetForegroundWindow()
        if self._hwnd and fg != self._hwnd.value:
            self._previous_foreground = fg
        self._hidden_until = 0
        if self._hwnd:
            user32.ShowWindow(self._hwnd, 4)  # SW_SHOWNOACTIVATE, in case it was hidden
            user32.SetForegroundWindow(self._hwnd)
        self.push('command', {'pins': self.apps.pins() if self.apps.ready.is_set() else []})

    def restore_foreground(self):
        if self._previous_foreground and user32.IsWindow(self._previous_foreground):
            user32.SetForegroundWindow(self._previous_foreground)
        self._previous_foreground = None

    # --- hiding, quitting ---
    def hide_for(self, minutes):
        self._hidden_until = time.time() + minutes * 60

    def bring_back(self):
        """Ends "Hide 1 hour" (the icon by the clock, or a shortcut)."""
        self._hidden_until = 0
        if self._hwnd:
            user32.ShowWindow(self._hwnd, 4)  # SW_SHOWNOACTIVATE

    def hidden(self):
        return time.time() < self._hidden_until

    # --- the icon by the clock ---
    def _on_window_thread(self, work):
        try:
            from System import Action
            self.window.native.BeginInvoke(Action(work))
        except Exception as e:
            print(f"Window Thread Error: {e}")

    def _sync_tray(self):
        wanted = bool(self.config.get('tray_icon', True))
        if wanted == (self._tray is not None):
            return
        if not wanted:
            self._tray.close()
            self._tray = None
            return
        try:
            from .tray import Tray
            self._tray = Tray(ICON_PATH, [
                (lambda: 'Show the island' if self.hidden() else 'Hide for 1 hour',
                 lambda: self.bring_back() if self.hidden() else self.hide_for(60)),
                ('Search and commands', self.open_command_bar),
                None,
                (lambda: 'Stop the timer' if self.focus.active else 'Focus for 25 minutes',
                 lambda: self.focus.stop() if self.focus.active else self.focus.start(25)),
                (lambda: 'End quiet time' if self.notices.quiet_reason() == 'asked' else 'Quiet for 1 hour',
                 lambda: self.notices.set_quiet(0 if self.notices.quiet_reason() == 'asked' else 60)),
                (lambda: 'Call Lumi back' if self.phone.lumi_away else 'Phone',
                 lambda: self.phone.hop('pc') if self.phone.lumi_away else self.open_app('phone')),
                None,
                ('Lumi Tools', self.open_tools),
                ('Settings', self.open_settings),
                ('Quit', self.quit),
            ], self._tray_clicked)
        except Exception as e:
            print(f"Tray Error: {e}")

    def _tray_clicked(self):
        self.bring_back()
        self.api.open_dashboard()

    def quit(self):
        if self._tray: self._on_window_thread(self._tray.close)
        self.hotkey.unregister()
        self.voice_hotkey.unregister()
        self._selection_hotkey.unregister();self._dictation_hotkey.unregister()
        if self.app_window: self.app_window.destroy()
        self.permissions.stop()
        self.phone.stop()
        self.pads.stop()
        self.agents.stop()
        if self.window: self.window.destroy()

    # --- watchers ---
    def set_pointer_tracking(self, on):
        if on: self._pointer_tracking.set()
        else: self._pointer_tracking.clear()

    def set_stats_watching(self, on):
        for watching in (self._stats_watching, SystemHelpers.watched):
            if on: watching.set()
            else: watching.clear()

    def _watch_pointer(self):
        # The page can't always tell when the mouse slides off the island onto see-through pixels,
        # so while a panel is open, check a few times a second whether the pointer is over our shapes
        GA_ROOT = 2
        last = None
        while True:
            if not self._pointer_tracking.is_set():
                last = None
                self._pointer_tracking.wait()
            pt = wintypes.POINT()
            user32.GetCursorPos(ctypes.byref(pt))
            inside = user32.GetAncestor(user32.WindowFromPoint(pt), GA_ROOT) == self._hwnd.value
            if inside != last:
                self.push('pointer', {'inside': inside})
                last = inside
            time.sleep(0.15)

    def watch_gaze(self, on, x=0, y=0):
        """The page says when Lumi's eyes are free to follow the cursor, and where they are (in window pixels)."""
        self._gaze_from = (float(x), float(y))
        if on: self._gaze_wanted.set()
        else: self._gaze_wanted.clear()

    def _watch_gaze(self):
        # The window is click-through, so the page only sees the mouse over its own shapes: this lets Lumi's eyes
        # follow it anywhere. Where the eyes should be is worked out here, and the page hears only when that visibly
        # changes; each message costs a redraw, and most cursor movement far away moves the eyes by nothing
        last_cursor, last_look, still = None, None, 0
        while True:
            if not self._gaze_wanted.is_set():
                last_look = None  # the page puts the eyes back by itself
                self._gaze_wanted.wait()
            time.sleep(0.12 if still < 20 else 0.3)  # slower once the cursor has been still for a few seconds
            if not self._hwnd or not self._window_visible():
                time.sleep(0.5)
                continue
            pt = wintypes.POINT()
            if not user32.GetCursorPos(ctypes.byref(pt)):
                continue
            if (pt.x, pt.y) == last_cursor and last_look is not None:
                still += 1
                continue
            last_cursor, still = (pt.x, pt.y), 0
            user32.ScreenToClient(self._hwnd, ctypes.byref(pt))
            look = eyes_toward(pt.x - self._gaze_from[0], pt.y - self._gaze_from[1], self._scale or 1)
            if look != last_look and self._gaze_wanted.is_set():
                last_look = look
                self.push('gaze', {'x': look[0], 'y': look[1]})

    def _window_visible(self):
        return bool(user32.IsWindowVisible(self._hwnd))

    def _watch_stats(self):
        # Live numbers while the dashboard is open, nothing otherwise
        while True:
            self._stats_watching.wait()
            time.sleep(2)
            if self._stats_watching.is_set():
                self.push('stats', SystemHelpers.get_stats())

    def _fullscreen_app_in_front(self):
        # QUNS_BUSY, QUNS_RUNNING_D3D_FULL_SCREEN, QUNS_PRESENTATION_MODE: what Windows itself uses to hold back notifications
        state = ctypes.c_int(0)
        if ctypes.windll.shell32.SHQueryUserNotificationState(ctypes.byref(state)) == 0 and state.value in (2, 3, 4):
            return True
        # Fallback for full-screen browser video: a non-maximized foreground window covering the island's whole monitor
        fg = user32.GetForegroundWindow()
        if not fg or fg == self._hwnd.value or user32.IsZoomed(fg):
            return False
        cls = ctypes.create_unicode_buffer(64)
        user32.GetClassNameW(fg, cls, 64)
        if cls.value in ('Progman', 'WorkerW', 'Shell_TrayWnd'):
            return False
        MONITOR_DEFAULTTONEAREST = 2
        monitor = user32.MonitorFromWindow(fg, MONITOR_DEFAULTTONEAREST)
        if monitor != user32.MonitorFromWindow(self._hwnd, MONITOR_DEFAULTTONEAREST):
            return False
        info = MONITORINFO()
        info.cbSize = ctypes.sizeof(MONITORINFO)
        rect = wintypes.RECT()
        if not user32.GetMonitorInfoW(monitor, ctypes.byref(info)) or not user32.GetWindowRect(fg, ctypes.byref(rect)):
            return False
        m = info.rcMonitor
        return rect.left <= m.left and rect.top <= m.top and rect.right >= m.right and rect.bottom >= m.bottom

    def _watch_visibility(self):
        # Step out of the way of full-screen apps (and while "Hide for 1 hour" runs); also re-snap if displays change
        SW_HIDE, SW_SHOWNOACTIVATE = 0, 4
        hidden = False
        away = False
        tick = 0
        battery = BatteryWatch()
        while True:
            # Lumi gets sleepy after 10 minutes without any keyboard or mouse input, and wakes when you're back
            idle = _seconds_since_input()
            if (idle > AWAY_AFTER) != away:
                away = not away
                self.push('presence', {'away': away})
            try:
                busy = not self.permissions.state() and (time.time() < self._hidden_until or (
                    self.config.get('hide_in_fullscreen', True) and self._fullscreen_app_in_front())
                )
            except Exception as e:
                print(f"Full-screen Check Error: {e}")
                busy = False
            if busy != hidden:
                user32.ShowWindow(self._hwnd, SW_HIDE if busy else SW_SHOWNOACTIVATE)
                hidden = busy
                self.notices.set_out_of_sight(hidden)
                self.push('visibility', {'hidden': hidden})  # Lumi stays quiet while out of sight
            self.notices.tick()
            if tick % 10 == 0 and battery_saver_on() != self.saver:
                self.saver = not self.saver
                self.push('power', {'saver': self.saver})
            if tick % 2 == 0:
                level, plugged, left = SystemHelpers.battery()
                event = battery.update(level, plugged)
                if event: self.push('battery', {'event': event, 'level': level, 'left': left})
            tick += 1
            if tick % 5 == 0 and not hidden:
                self._snap()
            if tick % 60 == 0 and self.season() != self._season_sent:  # a festive date began or ended while running
                self.push('prefs', self.prefs())
            time.sleep(1)

    # --- position and size ---
    def _window_rect(self):
        rect = wintypes.RECT()
        user32.GetWindowRect(self._hwnd, ctypes.byref(rect))
        return rect

    def _snap(self):
        """In top-centre mode, keeps the window centred at the top of the chosen display."""
        if not self._hwnd or self.config.get('anchor') != 'top_center':
            return
        monitors = list_monitors()
        if not monitors:
            return
        m = monitors[min(max(0, int(self.config.get('monitor', 0))), len(monitors) - 1)]
        r = self._window_rect()
        x = m['left'] + (m['width'] - (r.right - r.left)) // 2
        y = m['top']
        if (r.left, r.top) != (x, y):
            user32.SetWindowPos(self._hwnd, None, x, y, 0, 0, SWP_NOSIZE | SWP_NOZORDER | SWP_NOACTIVATE)

    def _on_moved(self, *args):
        # pywebview passes (x, y), newer versions may pass (window, x, y)
        x, y = args[-2:]
        self._watch_shake(int(x))
        if self.config.get('anchor') == 'free':
            self.config['geometry'].update({'x': int(x), 'y': int(y)})
            self.config.save_soon()
            return
        # In top-centre mode a drag picks the display; once it settles, snap to that display's top centre
        if self._snap_timer: self._snap_timer.cancel()
        self._snap_timer = threading.Timer(0.4, self._snap_to_nearest_display)
        self._snap_timer.daemon = True
        self._snap_timer.start()

    def _watch_shake(self, x):
        """Dragging the island quickly back and forth (4 turns within 1.2 s) makes Lumi dizzy."""
        now, s = time.monotonic(), self._shake
        if s['x'] is not None and abs(x - s['x']) >= 8:
            direction = 1 if x > s['x'] else -1
            if s['dir'] and direction != s['dir']:
                s['turns'].append(now)
            s['dir'] = direction
        if s['x'] is None or abs(x - s['x']) >= 8:
            s['x'] = x
        s['turns'] = [t for t in s['turns'] if now - t < 1.2]
        if len(s['turns']) >= 4 and now > s['quiet_until']:
            s['turns'], s['quiet_until'] = [], now + 3
            self.push('shake', {})

    def _snap_to_nearest_display(self):
        r = self._window_rect()
        cx, cy = (r.left + r.right) // 2, (r.top + r.bottom) // 2
        monitors = list_monitors()
        for i, m in enumerate(monitors):
            if m['left'] <= cx < m['left'] + m['width'] and m['top'] <= cy < m['top'] + m['height']:
                if i != self.config.get('monitor'):
                    self.config['monitor'] = i
                    self.config.save()
                break
        self._snap()

    def _fit_height(self, content_height):
        # Grow or shrink the window to what's on screen, so nothing (like a long reply) gets cut off
        if not self._hwnd or not self._scale:
            return
        wanted = int(max(MIN_HEIGHT, content_height + 16) * self._scale)
        r = self._window_rect()
        if abs((r.bottom - r.top) - wanted) > 4 * self._scale:
            user32.SetWindowPos(self._hwnd, None, 0, 0, r.right - r.left, wanted, SWP_NOMOVE | SWP_NOZORDER | SWP_NOACTIVATE)

    # --- transparency and hit areas ---
    def _key_out_background(self):
        """With transparent=True, WebView2 shows the WinForms form behind the page (grey by default).
        Paint that form in TRANSPARENT_KEY and make it a layered window where pixels of exactly that color
        are invisible, leaving only the island and Lumi on screen. Runs on the window's own thread from
        before_show, so the window is never on screen without it."""
        form = self.window.native
        from System.Drawing import ColorTranslator
        from Microsoft.Win32 import SystemEvents
        form.BackColor = ColorTranslator.FromHtml(TRANSPARENT_KEY)
        hwnd = ctypes.c_void_p(form.Handle.ToInt64())
        _remove_backdrop(hwnd)
        GWL_EXSTYLE, WS_EX_LAYERED, LWA_COLORKEY = -20, 0x80000, 0x1
        user32.GetWindowLongW.restype = ctypes.c_long
        style = user32.GetWindowLongW(hwnd, GWL_EXSTYLE)
        user32.SetWindowLongW(hwnd, GWL_EXSTYLE, style | WS_EX_LAYERED)
        r, g, b = (int(TRANSPARENT_KEY[i:i + 2], 16) for i in (1, 3, 5))
        user32.SetLayeredWindowAttributes(hwnd, r | (g << 8) | (b << 16), 0, LWA_COLORKEY)
        # pywebview puts the Mica backdrop back in dark mode every time Windows broadcasts a settings change
        # (theme, accent, wallpaper, setx...), which filled the see-through area with a grey slab until restart.
        # Its handler was added when the form was built, so this one runs after it and takes Mica off again.
        self._backdrop_guard = lambda *a: _remove_backdrop(hwnd)
        SystemEvents.UserPreferenceChanged += self._backdrop_guard
        self._keyed_out = True

    def _on_shown(self, *args):
        try:
            form = self.window.native
            if not self._keyed_out:  # before_show didn't manage it: do it now
                from System import Action
                form.Invoke(Action(self._key_out_background))
            hwnd = ctypes.c_void_p(form.Handle.ToInt64())
        except Exception as e:
            print(f"Transparency Error: {e}")
            return
        self._hwnd = hwnd
        self._snap()
        for watcher in (self._watch_visibility, self._watch_pointer, self._watch_stats, self._watch_gaze):
            threading.Thread(target=watcher, daemon=True).start()
        self.pc.start()
        self.windows_notices.start()
        self.clips.start()
        self._on_window_thread(self._sync_tray)
        self.reminders.start()
        self.weather.start()
        recap = threading.Timer(25, self.offer_weekly_summary)  # once the island has settled
        recap.daemon = True
        recap.start()

    def update_hit_areas(self, shapes, page_width, content_height=0, seq=None, wait=False):
        # Keyed-out pixels let the mouse through, so paint the form behind the page in HIT_COLOR
        # wherever the page has a solid shape; returns False if the window isn't ready yet.
        # wait: return once it's on screen (or after 0.3 s), for a page about to draw something smaller
        form = self.window.native if self.window else None
        if form is None or not page_width or not self._hwnd:
            return False
        # Each call from the page runs on its own thread, so an older one can arrive last. The page numbers them
        # (starting again at 1 when it reloads); anything older than the newest seen is dropped
        if seq is not None:
            if seq != 1 and seq < self._hit_seq:
                return True
            self._hit_seq = seq
        from System import Action
        from System.Drawing import Bitmap, Graphics, SolidBrush, ColorTranslator, Rectangle
        from System.Drawing.Drawing2D import GraphicsPath
        from System.Drawing.Imaging import PixelFormat
        from System.Windows.Forms import ImageLayout

        self._scale = form.ClientSize.Width / page_width  # CSS pixels -> physical pixels

        def paint():
            self._paint_queued = False
            shapes, page_width, content_height = self._pending_paint  # the newest, whichever call queued this
            waiting, self._paint_waiters = self._paint_waiters, []
            picture(shapes, page_width)
            for done in waiting:
                done.set()
            # Resized only after the new picture is on screen: growing the window takes a moment, and the old
            # picture would stay up all that time
            if content_height:
                self._fit_height(content_height)

        def picture(shapes, page_width):
            w, h = form.ClientSize.Width, form.ClientSize.Height
            if w <= 0 or h <= 0:
                return
            scale = w / page_width
            # No alpha channel: WinForms treats a background image with one as see-through and, on a window with
            # no parent, first fills it with SystemColors.Control (#F0F0F0). The form isn't double-buffered, so
            # that light grey fill sometimes reached the screen for a frame: the island's white flash
            bmp = Bitmap(w, h, PixelFormat.Format24bppRgb)
            g = Graphics.FromImage(bmp)
            g.Clear(ColorTranslator.FromHtml(TRANSPARENT_KEY))
            brush = SolidBrush(ColorTranslator.FromHtml(HIT_COLOR))
            for s in shapes:
                x, y, sw, sh = (int(round(s[k] * scale)) for k in ('x', 'y', 'w', 'h'))
                if sw <= 0 or sh <= 0:
                    continue
                if s.get('ellipse'):
                    g.FillEllipse(brush, Rectangle(x, y, sw, sh))
                    continue
                d = min(int(round(s.get('radius', 0) * scale)) * 2, sw, sh)
                if d <= 0:
                    g.FillRectangle(brush, Rectangle(x, y, sw, sh))
                    continue
                path = GraphicsPath()
                path.AddArc(Rectangle(x, y, d, d), 180.0, 90.0)
                path.AddArc(Rectangle(x + sw - d, y, d, d), 270.0, 90.0)
                path.AddArc(Rectangle(x + sw - d, y + sh - d, d, d), 0.0, 90.0)
                path.AddArc(Rectangle(x, y + sh - d, d, d), 90.0, 90.0)
                path.CloseFigure()
                g.FillPath(brush, path)
                path.Dispose()
            brush.Dispose()
            g.Dispose()
            old = form.BackgroundImage
            # Drawn once, never tiled: while the window is growing, an older, shorter picture would otherwise repeat
            form.BackgroundImageLayout = getattr(ImageLayout, 'None')
            form.BackgroundImage = bmp
            # Repaint now. Windows paints only when nothing else is queued, so while something moves every frame the
            # screen kept an old picture: dark copies of the island and Lumi left behind
            form.Update()
            if old is not None:
                old.Dispose()

        # One paint waits at a time, and it takes whatever is newest when it runs. A paint takes tens of
        # milliseconds and the page can send one every frame; queued one each, the screen fell further and further
        # behind, leaving the paint under things that had already closed or moved
        self._pending_paint = (shapes, page_width, content_height)
        done = threading.Event()
        if wait:
            self._paint_waiters.append(done)
        if self._paint_queued:
            if wait:
                done.wait(0.3)
            return True
        self._paint_queued = True
        try:
            form.BeginInvoke(Action(paint))
        except Exception as e:
            self._paint_queued = False
            print(f"Hit Area Error: {e}")
            return False
        if wait:
            done.wait(0.3)
        return True

    # --- start ---
    def start(self):
        self._cleanup_old_storage()
        migrate_from_config(self.config)
        SystemHelpers.start_samplers()
        self._apply_auto_start()
        self.media.start()
        self.agents.start()
        self.permissions.start()
        threading.Thread(target=self.phone.start_if_paired, daemon=True).start()
        self.hotkey_error = self.hotkey.register(self.config.get('hotkey', 'Win+Alt+Space'))
        if self.config.get('voice_hotkey') and (problem := self.voice_hotkey.register(self.config['voice_hotkey'])):
            print(f'Voice shortcut: {problem}')
        if self.config.get('tool_shortcuts'):
            try:self.configure_tool_shortcuts(True)
            except ValueError as error:print(f'Tool shortcut: {error}')
        # Load the pinned apps' icons and open the audio device now, so the command bar and volume respond instantly
        threading.Thread(target=lambda: (self.apps.ready.wait(), self.apps.pins()), daemon=True).start()
        threading.Thread(target=Volume.warm_up, daemon=True).start()

        geo = self.config['geometry']
        free = self.config.get('anchor') == 'free'
        bridge.harden()  # before any window exists: the bridge only takes public method names, on Lumi's own pages
        # easy_drag would make any press-and-drag move the window, even selecting text; the page marks what drags it
        # transparent=True alone leaves a grey background on Windows; see _on_shown
        self.window = webview.create_window(
            WINDOW_TITLE,
            url='ui/island.html',
            frameless=True, easy_drag=False, on_top=True, shadow=False,
            transparent=True, background_color=TRANSPARENT_KEY,
            width=WINDOW_WIDTH, height=360,
            x=geo.get('x') if free else None, y=geo.get('y') if free else 0,
            js_api=self.api
        )
        self.window.events.before_show += self._key_out_background
        self.window.events.moved += self._on_moved
        self.window.events.shown += self._on_shown
        if not FROZEN:
            # Or the taskbar files Lumi's windows under Python, with Python's icon
            ctypes.windll.shell32.SetCurrentProcessExplicitAppUserModelID('LumiIsland.FromSource')
        # The Battle Realm loads JavaScript modules, which need the right type even where Windows' registry says otherwise
        mimetypes.add_type('text/javascript', '.js')
        webview.start(debug=False, http_server=True, storage_path=str(STORAGE_PATH),
                      icon=str(ICON_PATH) if ICON_PATH.is_file() else None)
        self.hotkey.unregister()


def _fit_to_screen(width, height):
    """Shrinks the Lumi window to fit the usable screen (a 1080p screen at 150% scaling is only 1280x720 points)."""
    try:
        area = wintypes.RECT()
        ctypes.windll.user32.SystemParametersInfoW(0x0030, 0, ctypes.byref(area), 0)  # SPI_GETWORKAREA
        try: scale = ctypes.windll.user32.GetDpiForSystem() / 96
        except Exception: scale = 1
        usable_w, usable_h = (area.right - area.left) / scale, (area.bottom - area.top) / scale
        if usable_w > 0 and usable_h > 0:
            return int(min(width, usable_w - 40)), int(min(height, usable_h - 60))
    except Exception as e:
        print(f'Window size: {e}')
    return width, height


AWAY_AFTER = 600  # seconds
EYE_REACH = 3     # CSS pixels Lumi's eyes can move from the middle


def eyes_toward(dx, dy, scale=1):
    """Where Lumi's eyes sit (CSS pixels, in half-pixel steps) to look at a point dx, dy window pixels away."""
    distance = math.hypot(dx, dy)
    if not distance:
        return 0.0, 0.0
    reach = min(EYE_REACH, distance / scale / 50)
    return tuple(round(reach * v / distance * 2) / 2 for v in (dx, dy))


class LASTINPUTINFO(ctypes.Structure):
    _fields_ = [('cbSize', ctypes.c_uint), ('dwTime', ctypes.c_uint)]


def _seconds_since_input():
    info = LASTINPUTINFO(ctypes.sizeof(LASTINPUTINFO), 0)
    if not user32.GetLastInputInfo(ctypes.byref(info)):
        return 0
    return ((ctypes.windll.kernel32.GetTickCount() - info.dwTime) & 0xFFFFFFFF) / 1000


def _remove_backdrop(hwnd):
    # pywebview gives windows a Mica backdrop in dark mode, which would fill the keyed-out pixels
    DWMWA_SYSTEMBACKDROP_TYPE, DWMSBT_NONE = 38, 1
    backdrop = ctypes.c_int(DWMSBT_NONE)
    ctypes.windll.dwmapi.DwmSetWindowAttribute(hwnd, DWMWA_SYSTEMBACKDROP_TYPE, ctypes.byref(backdrop), ctypes.sizeof(backdrop))


def _windows_uses_dark_theme():
    try:
        with winreg.OpenKey(winreg.HKEY_CURRENT_USER, r'Software\Microsoft\Windows\CurrentVersion\Themes\Personalize') as k:
            return winreg.QueryValueEx(k, 'AppsUseLightTheme')[0] == 0
    except OSError:
        return True
