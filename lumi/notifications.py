"""Lumi's notifications: what arrives, whether now is a good moment, and what arrived earlier.

Two kinds come in: Lumi's own (a reminder, an agent that finished) and, only if you turn it on, the ones other apps
show in Windows. Everything is kept in memory, never in a file, and nothing is sent anywhere.

Quiet: during quiet hours, a focus session, a full-screen app or while you've asked for quiet, new ones are held.
Lumi says how many arrived once it's over. Urgent ones (a reminder you set) always come through.

Windows' own banners are not replaced: an app can read notifications, but only Windows can turn its banners off."""
import itertools
import os
import re
import threading
import time
from datetime import datetime
from pathlib import Path

HISTORY = 60
TITLE_MAX, BODY_MAX = 120, 400
SNOOZE_MINUTES = 10
_CLOCK = re.compile(r'([01]?\d|2[0-3]):([0-5]\d)')


def clean_clock(text):
    """"7:05" -> "07:05", or None if it isn't a time of day."""
    match = _CLOCK.fullmatch(str(text or '').strip())
    return f'{int(match[1]):02d}:{match[2]}' if match else None


def in_quiet_hours(start, end, now):
    """Whether now falls between two "HH:MM" times; a range such as 22:00 to 07:00 runs past midnight."""
    start, end = clean_clock(start), clean_clock(end)
    if not start or not end or start == end:
        return False
    clock = now.strftime('%H:%M')
    return start <= clock < end if start < end else clock >= start or clock < end


class NotificationCentre:
    def __init__(self, config, push, focusing=lambda: False, clock=time.time):
        self._config, self._push, self._focusing, self._clock = config, push, focusing, clock
        self._lock = threading.RLock()
        self._items = []          # newest first
        self._ids = itertools.count(1)
        self._quiet_until = 0.0
        self._out_of_sight = False  # a full-screen app is in front, or the island is hidden
        self._was_quiet = False
        self.problem = ''         # why Windows' notifications can't be read, for Settings

    # --- is this a good moment? ---
    def quiet_reason(self):
        """'' when Lumi may speak up, otherwise why not: 'asked', 'focus', 'hours' or 'screen'."""
        now = self._clock()
        if now < self._quiet_until: return 'asked'
        if self._config.get('quiet_in_focus', True) and self._focusing(): return 'focus'
        if self._config.get('quiet_hours') and in_quiet_hours(self._config.get('quiet_from'), self._config.get('quiet_to'),
                                                              datetime.fromtimestamp(now)): return 'hours'
        if self._out_of_sight: return 'screen'
        return ''

    def set_quiet(self, minutes):
        """Quiet for a while; 0 ends it."""
        minutes = max(0, min(24 * 60, float(minutes)))
        with self._lock:
            self._quiet_until = self._clock() + minutes * 60 if minutes else 0.0
        self.tick()
        self.changed()

    def set_out_of_sight(self, hidden):
        self._out_of_sight = bool(hidden)

    # --- arriving ---
    def post(self, app, title, body='', urgent=False, app_id='', source='lumi', shown=False):
        """Adds one. shown: something else on the island already shows it, so it only goes into the history."""
        app = ' '.join(str(app or '').split())[:60] or 'An app'
        if source == 'windows' and app in (self._config.get('notify_muted') or []):
            return None
        item = {'id': next(self._ids), 'app': app, 'title': ' '.join(str(title or '').split())[:TITLE_MAX] or app,
                'body': str(body or '').strip()[:BODY_MAX], 'at': self._clock(), 'urgent': bool(urgent), 'app_id': str(app_id or ''),
                'source': source, 'seen': bool(shown), 'held': False, 'snoozed': 0.0}
        with self._lock:
            item['held'] = not shown and not urgent and bool(self.quiet_reason())
            self._items = ([item] + self._items)[:HISTORY]
        if not shown and not item['held']:
            self._show(item)
        else:
            self.changed()
        return item['id']

    def _show(self, item):
        with self._lock:
            waiting = sum(1 for i in self._items if not i['seen'] and not i['snoozed'])
        self.changed()  # the count and the history first, then the preview
        self._push('notice', dict(self.public(item), waiting=waiting))

    def tick(self):
        """Once a second: snoozed ones come back, and what was held is announced when quiet ends."""
        now, quiet = self._clock(), bool(self.quiet_reason())
        back, held = [], 0
        with self._lock:
            for item in self._items:
                if item['snoozed'] and item['snoozed'] <= now and not quiet:
                    item['snoozed'] = 0.0
                    back.append(item)
            if self._was_quiet and not quiet:
                for item in self._items:
                    if item['held']:
                        item['held'] = False
                        held += not item['seen']
            ended, self._was_quiet = self._was_quiet and not quiet, quiet
        for item in back:
            self._show(item)
        if held:
            self._push('notice_summary', {'count': held})
        if ended:
            self.changed()

    # --- answering ---
    def _find(self, ident):
        return next((i for i in self._items if i['id'] == ident), None)

    def get(self, ident):
        with self._lock:
            item = self._find(ident)
            return dict(item) if item else None

    def dismiss(self, ident):
        with self._lock:
            before = len(self._items)
            self._items = [i for i in self._items if i['id'] != ident]
            found = len(self._items) != before
        self.changed()
        return found

    def clear(self):
        with self._lock:
            self._items = [i for i in self._items if i['snoozed']]  # a snoozed one was asked for again
        self.changed()

    def snooze(self, ident, minutes=SNOOZE_MINUTES):
        with self._lock:
            item = self._find(ident)
            if not item:
                return False
            item.update(snoozed=self._clock() + max(1, min(1440, float(minutes))) * 60, seen=False, held=False)
        self.changed()
        return True

    def seen(self):
        with self._lock:
            for item in self._items:
                if not item['snoozed']:
                    item['seen'] = True
        self.changed()

    def mute_app(self, app, muted=True):
        """Lumi stops passing on one app's notifications (or starts again)."""
        muted_apps = [a for a in (self._config.get('notify_muted') or []) if a != app]
        if muted:
            muted_apps.append(str(app)[:60])
            with self._lock:
                self._items = [i for i in self._items if i['app'] != app or i['source'] != 'windows']
        self._config['notify_muted'] = muted_apps[-100:]
        self._config.save()
        self.changed()

    # --- for the page ---
    @staticmethod
    def public(item):
        return {k: item[k] for k in ('id', 'app', 'title', 'body', 'at', 'urgent', 'source', 'seen')} | {
            'snoozed': bool(item['snoozed']), 'can_open': bool(item['app_id'])}

    def state(self):
        with self._lock:
            items = [self.public(i) for i in self._items]
        return {'items': items, 'unread': sum(1 for i in items if not i['seen'] and not i['snoozed']),
                'quiet': self.quiet_reason(), 'windows': bool(self._config.get('notify_windows')), 'problem': self.problem}

    def changed(self):
        self._push('notices', self.state())


# --- Windows' notifications ---
DENIED = 'Windows is not letting Lumi read notifications. Allow it under Notification access in Windows Settings.'
CHANGE_FILES = ('wpndatabase.db-wal', 'wpndatabase.db')


def change_mark():
    """When Windows last touched its notification store (its date only; the file is never opened). Asking Windows for the
    list takes a quarter of a second of work, so that is only done after this moves."""
    folder = Path(os.environ.get('LOCALAPPDATA', '')) / 'Microsoft' / 'Windows' / 'Notifications'
    marks = []
    for name in CHANGE_FILES:
        try:
            stat = (folder / name).stat()
            marks.append((stat.st_mtime_ns, stat.st_size))
        except OSError:
            marks.append(None)
    return tuple(marks)


class WindowsReader:
    """Windows' own UserNotificationListener, through the .NET runtime pywebview already loads (no extra package)."""

    def __init__(self):
        import clr  # noqa: F401
        from System import Array, Enum, Int32, Object, Type
        self._args = lambda *values: Array[Object](list(values))
        self._int = Int32
        self._type = lambda name: Type.GetType(name + ', Windows, ContentType=WindowsRuntime')
        self._listener = self._type('Windows.UI.Notifications.Management.UserNotificationListener')
        self._current = self._listener.GetProperty('Current').GetValue(None)
        self._note = self._type('Windows.UI.Notifications.UserNotification')
        generic = 'System.Collections.Generic.'
        self._list = Type.GetType(generic + 'IReadOnlyList`1').MakeGenericType(self._note)
        self._count = Type.GetType(generic + 'IReadOnlyCollection`1').MakeGenericType(self._note)
        self._info = self._type('Windows.Foundation.IAsyncInfo')
        self._operation = self._type('Windows.Foundation.IAsyncOperation`1')
        self._toasts = Enum.ToObject(self._type('Windows.UI.Notifications.NotificationKinds'), 1)

    def _wait(self, operation, result_type, timeout=8):
        deadline = time.monotonic() + timeout
        while str(self._info.GetProperty('Status').GetValue(operation, None)) == 'Started':
            if time.monotonic() > deadline:
                raise TimeoutError('Windows did not answer')
            time.sleep(0.01)
        return self._operation.MakeGenericType(result_type).GetMethod('GetResults').Invoke(operation, self._args())

    def allowed(self):
        if str(self._current.GetAccessStatus()) == 'Allowed':
            return True
        status = self._type('Windows.UI.Notifications.Management.UserNotificationListenerAccessStatus')
        operation = self._listener.GetMethod('RequestAccessAsync').Invoke(self._current, self._args())
        return str(self._wait(operation, status, 60)) == 'Allowed'

    def read(self, known=()):
        """{id: None for ones in known, otherwise (app, app id, title, body)}: known ones aren't read again."""
        operation = self._listener.GetMethod('GetNotificationsAsync').Invoke(self._current, self._args(self._toasts))
        found = self._wait(operation, self._list)
        notes = {}
        for index in range(self._count.GetProperty('Count').GetValue(found, None)):
            note = self._list.GetProperty('Item').GetValue(found, self._args(self._int(index)))
            ident = int(self._note.GetProperty('Id').GetValue(note, None))
            notes[ident] = None if ident in known else self._details(note)
        return notes

    def _details(self, note):
        app, app_id, texts = '', '', []
        try:
            info = self._note.GetProperty('AppInfo').GetValue(note, None)
            app, app_id = str(info.DisplayInfo.DisplayName or ''), str(info.AppUserModelId or '')
        except Exception:
            pass  # some notifications come from things that aren't apps
        try:
            binding = self._note.GetProperty('Notification').GetValue(note, None).Visual.GetBinding('ToastGeneric')
            texts = [str(e.Text) for e in binding.GetTextElements()] if binding else []
        except Exception:
            pass
        return app, app_id, texts[0] if texts else '', '\n'.join(texts[1:])


class WindowsNotifications:
    """Passes on new notifications while the setting is on. Off, it reads nothing at all."""

    def __init__(self, config, centre, reader=WindowsReader, mark=change_mark):
        self._config, self._centre, self._make_reader, self._mark = config, centre, reader, mark
        self._wake = threading.Event()
        self._reader = self._known = self._last_mark = None
        self._checked = 0.0

    def refresh(self):
        self._wake.set()  # the setting changed

    def start(self):
        def loop():
            while True:
                if not self._config.get('notify_windows'):
                    self._reader = self._known = None
                    self._centre.problem = ''
                    self._wake.wait()
                    self._wake.clear()
                    continue
                try:
                    self.step()
                    pause = 1
                except Exception as e:
                    print(f"Notification Read Error: {type(e).__name__}: {e}")
                    self._centre.problem, self._reader, pause = 'Windows notifications can\'t be read right now.', None, 60
                self._wake.wait(pause)
                self._wake.clear()
        threading.Thread(target=loop, daemon=True).start()

    def step(self):
        if self._reader is None:
            reader = self._make_reader()
            if not reader.allowed():
                self._centre.problem = DENIED
                self._wake.wait(30)
                return
            self._reader, self._centre.problem = reader, ''
            self._known = None
        mark = self._mark()
        if self._known is not None and mark == self._last_mark and time.monotonic() - self._checked < 60:
            return
        self._last_mark, self._checked = mark, time.monotonic()
        notes = self._reader.read(self._known if self._known is not None else _Everything())
        fresh = [n for ident, n in sorted(notes.items()) if n is not None]
        self._known = set(notes)  # the first look only learns what was already there
        for app, app_id, title, body in fresh:
            self._centre.post(app, title, body, app_id=app_id, source='windows')


class _Everything:
    def __contains__(self, _):
        return True
