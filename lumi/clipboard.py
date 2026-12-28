"""Recent copies: the last few pieces of text you copied, so you can copy one again. Off until you turn it on.

Kept in memory only and gone when Lumi closes. Anything a password manager marks as private is skipped, using the same
marks Windows' own clipboard history (Win+V) respects. Pictures and files are not kept."""
import ctypes
import itertools
import threading
import time

LIMIT = 25
LONGEST = 20000
INTERVAL = 0.8


def _formats():
    import win32clipboard as cb
    return {name: cb.RegisterClipboardFormat(name) for name in
            ('ExcludeClipboardContentFromMonitorProcessing', 'CanIncludeInClipboardHistory', 'Clipboard Viewer Ignore')}


def read_text():
    """The text on the clipboard, or None if there is none, it is marked private, or another app holds it open."""
    import win32clipboard as cb
    marks = _formats()
    for _ in range(5):
        try:
            cb.OpenClipboard()
            break
        except cb.error:
            time.sleep(0.03)
    else:
        return None
    try:
        if cb.IsClipboardFormatAvailable(marks['ExcludeClipboardContentFromMonitorProcessing']) \
                or cb.IsClipboardFormatAvailable(marks['Clipboard Viewer Ignore']):
            return None
        if cb.IsClipboardFormatAvailable(marks['CanIncludeInClipboardHistory']):
            allowed = cb.GetClipboardData(marks['CanIncludeInClipboardHistory'])
            if not allowed or not any(bytes(allowed)[:4]):
                return None
        if not cb.IsClipboardFormatAvailable(cb.CF_UNICODETEXT):
            return None
        return cb.GetClipboardData(cb.CF_UNICODETEXT)
    except (cb.error, TypeError):
        return None
    finally:
        cb.CloseClipboard()


class ClipboardHistory:
    def __init__(self, config, push, read=read_text, sequence=None):
        self._config, self._push, self._read = config, push, read
        self._sequence = sequence or ctypes.windll.user32.GetClipboardSequenceNumber
        self._lock = threading.Lock()
        self._wake = threading.Event()
        self._ids = itertools.count(1)
        self._items = []
        self._last = None

    def refresh(self):
        if not self._config.get('clipboard_history'):
            self.clear()  # turned off: forget everything now
        self._wake.set()

    def start(self):
        def loop():
            while True:
                if not self._config.get('clipboard_history'):
                    self._last = None
                    self._wake.wait()
                    self._wake.clear()
                    continue
                try:
                    self.step()
                except Exception as e:
                    print(f"Clipboard Error: {type(e).__name__}")  # never what was copied
                self._wake.wait(INTERVAL)
                self._wake.clear()
        threading.Thread(target=loop, daemon=True).start()

    def step(self):
        """Looks only when Windows' clipboard counter has moved since last time."""
        number = self._sequence()
        if self._last is None:
            self._last = number  # what was copied before this was turned on stays private
            return
        if number == self._last:
            return
        self._last = number
        text = self._read()
        if not isinstance(text, str) or not text.strip() or len(text) > LONGEST:
            return
        with self._lock:
            if not self._config.get('clipboard_history'):
                return
            kept = [i for i in self._items if i['text'] != text]
            self._items = ([{'id': next(self._ids), 'text': text}] + kept)[:LIMIT]
        self._push('clips_changed', self.state())

    def state(self):
        with self._lock:
            items = [{'id': i['id'], 'text': ' '.join(i['text'].split())[:160]} for i in self._items]
        return {'on': bool(self._config.get('clipboard_history')), 'items': items}

    def text(self, ident):
        with self._lock:
            return next((i['text'] for i in self._items if i['id'] == ident), None)

    def remove(self, ident):
        with self._lock:
            self._items = [i for i in self._items if i['id'] != ident]
        self._push('clips_changed', self.state())

    def clear(self):
        with self._lock:
            self._items = []
        self._push('clips_changed', self.state())
