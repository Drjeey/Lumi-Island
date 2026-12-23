"""What the one Lumi window (ui/app.html) can call: the tools and the settings together."""
import json
import os

from .api import SettingsAPI
from .config import DATA_DIR
from .practical_api import PracticalAPI


ROOM_PATH = DATA_DIR / 'room.json'
BATTLE_PATH = DATA_DIR / 'battle.json'


def _load(path):
    try:
        return path.read_text(encoding='utf-8')
    except OSError:
        return ''


def _save(path, text):
    if not isinstance(text, str) or len(text) > 200_000:
        return False
    try:
        if not isinstance(json.loads(text), dict):
            return False
        partial = path.with_name(path.name + '.tmp')
        partial.write_text(text, encoding='utf-8')
        os.replace(partial, path)
    except (ValueError, OSError):
        return False
    return True


class AppAPI(PracticalAPI, SettingsAPI):
    """PracticalAPI sets up the state; SettingsAPI only needs the controller, which that includes."""

    # --- Lumi's room (the home page) ---
    # The window forgets web storage when Lumi closes, so the room's progress is kept in a file beside your settings
    def room_state(self):
        focus = self._ctrl.focus
        return {'rounds': focus.today()['sessions'], 'all_rounds': focus.totals()['sessions'], 'running': focus.active}

    def room_focus(self):
        if not self._ctrl.focus.active:
            self._ctrl.focus.start(25)

    def room_load(self):
        return _load(ROOM_PATH)

    def room_save(self, text):
        return _save(ROOM_PATH, text)

    # --- Battle Realm settings, keys and wins ---
    def battle_load(self):
        return _load(BATTLE_PATH)

    def battle_save(self, text):
        return _save(BATTLE_PATH, text)

    # --- Play on phone: a QR code for the Battle Realm's web copy ---
    def battle_phone(self):
        from . import phone
        try:
            import segno
        except ImportError:
            return {'error': 'The QR code package is missing. Run: pip install -r requirements.txt'}
        url = phone.address(_load(ROOM_PATH))
        code = segno.make(url, error='m', micro=False)
        return {'url': phone.SITE, 'qr': code.svg_data_uri(scale=6, border=4, dark='#1C1C1E', light='#FFFFFF')}
