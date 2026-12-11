"""What the one Lumi window (ui/app.html) can call: the tools and the settings together."""
import json
import os

from .api import SettingsAPI
from .config import DATA_DIR
from .practical_api import PracticalAPI


ROOM_PATH = DATA_DIR / 'room.json'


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
        try:
            return ROOM_PATH.read_text(encoding='utf-8')
        except OSError:
            return ''

    def room_save(self, text):
        if not isinstance(text, str) or len(text) > 200_000:
            return False
        try:
            if not isinstance(json.loads(text), dict):
                return False
            partial = ROOM_PATH.with_name(ROOM_PATH.name + '.tmp')
            partial.write_text(text, encoding='utf-8')
            os.replace(partial, ROOM_PATH)
        except (ValueError, OSError):
            return False
        return True
