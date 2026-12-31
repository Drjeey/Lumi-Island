"""What the one Lumi window (ui/app.html) can call: the tools and the settings together."""
import base64
import json
import os
from datetime import datetime
from pathlib import Path

from .api import SettingsAPI
from .config import DATA_DIR
from .practical_api import PracticalAPI


ROOM_PATH = DATA_DIR / 'room.json'
BATTLE_PATH = DATA_DIR / 'battle.json'
AQUA_PATH = DATA_DIR / 'aqua.json'
DRAGONS_PATH = DATA_DIR / 'dragons.json'
WINTER_PATH = DATA_DIR / 'winter.json'
PARTY_PATH = DATA_DIR / 'party.json'
PICTURES = Path.home() / 'Pictures'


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

    # --- Aqua Adventures settings, and the shells Lumi has found ---
    def aqua_load(self):
        return _load(AQUA_PATH)

    def aqua_save(self, text):
        return _save(AQUA_PATH, text)

    # --- Dragon Realms settings, and how far Kindle trusts Lumi ---
    def dragons_load(self):
        return _load(DRAGONS_PATH)

    def dragons_save(self, text):
        return _save(DRAGONS_PATH, text)

    # --- Winterlight Realms settings, the tree Lumi has decorated, and how far the story is ---
    def winter_load(self):
        return _load(WINTER_PATH)

    def winter_save(self, text):
        return _save(WINTER_PATH, text)

    # --- Lumi Party: its stars and settings ---
    def party_load(self):
        return _load(PARTY_PATH)

    def party_save(self, text):
        return _save(PARTY_PATH, text)

    def winter_photo(self, data):
        """Keeps a postcard made in Winterlight in the Pictures folder. Returns where it went, or ''."""
        kind = {'data:image/jpeg;base64': 'jpg', 'data:image/png;base64': 'png'}
        head, _, body = data.partition(',') if isinstance(data, str) else ('', '', '')
        if head not in kind or not body or len(body) > 12_000_000:
            return ''
        try:
            picture = base64.b64decode(body, validate=True)
            folder = PICTURES if PICTURES.is_dir() else DATA_DIR
            path = folder / f'Winterlight {datetime.now():%Y-%m-%d %H%M%S %f}.{kind[head]}'
            with open(path, 'xb') as file:
                file.write(picture)
        except (ValueError, OSError):
            return ''
        return str(path)

    # --- Lumi on your phone (phone_link.py) ---
    def phone_state(self):
        return self._ctrl.phone.state()

    def phone_pair(self):
        found = self._ctrl.phone.begin_pairing()
        if found.get('error'):
            return {'error': found['error']}
        try:
            import segno
        except ImportError:
            self._ctrl.phone.cancel_pairing()
            return {'error': 'The QR code package is missing. Run: pip install -r requirements.txt'}
        code = segno.make(found['url'], error='l', micro=False)
        return {'qr': code.svg_data_uri(scale=6, border=4, dark='#1C1C1E', light='#FFFFFF'), 'seconds': found['seconds']}

    def phone_cancel(self): self._ctrl.phone.cancel_pairing()
    def phone_hop(self, to): return self._ctrl.phone.hop(to)
    def phone_forget(self): self._ctrl.phone.forget()

    # --- Phones as gamepads (pads.py) ---
    def pads_state(self): return self._ctrl.pads.state()

    def pads_invite(self):
        found = self._ctrl.pads.invite()
        if found.get('error'): return found
        try:
            import segno
        except ImportError:
            self._ctrl.pads.uninvite()
            return {'error': 'The QR code package is missing. Run: pip install -r requirements.txt'}
        code = segno.make(found['url'], error='m', micro=False)
        return {'url': found['url'], 'qr': code.svg_data_uri(scale=6, border=4, dark='#1C1C1E', light='#FFFFFF')}

    def pads_uninvite(self): self._ctrl.pads.uninvite()
    def pads_remove(self, slot): self._ctrl.pads.remove(slot)
    def pads_opened(self, place): self._ctrl.pads.opened(place)
    def pads_tell(self, slot, message): return self._ctrl.pads.tell(slot, message)

    def pads_wanted(self):
        wanted, self._ctrl.pads.wanted = self._ctrl.pads.wanted, ''
        return wanted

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
