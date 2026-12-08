"""Whether it's raining where you are, so Lumi can hold an umbrella. Off until you type a town in Settings.

The town's name goes to Open-Meteo (open-meteo.com, no account or key) to find it and ask about the weather there.
Nothing else is sent, and your location is never looked up for you."""
import json
import re
import threading
import time
from urllib.parse import urlencode
from urllib.request import Request, urlopen

PLACES_URL = 'https://geocoding-api.open-meteo.com/v1/search?'
WEATHER_URL = 'https://api.open-meteo.com/v1/forecast?'
EVERY = 30 * 60
RETRY = 5 * 60
# WMO weather codes for drizzle, rain, freezing rain, showers and thunderstorms
RAIN_CODES = set(range(51, 68)) | {80, 81, 82, 95, 96, 99}
_TOWN = re.compile(r"[^\W_](?:[\w .,'()\-]{0,59})")


def clean_town(value):
    """The town tidied up, '' for none, or None if it isn't a usable name."""
    town = ' '.join(str(value or '').split())
    if not town:
        return ''
    return town if _TOWN.fullmatch(town) else None


def _get(url, opener):
    with opener(Request(url, headers={'User-Agent': 'LumiIsland'}), timeout=8) as reply:
        return json.loads(reply.read(200_000))


def look_up(town, opener=urlopen):
    """(is it raining, the place found as "Name, Country"). Raises LookupError for a town nobody knows."""
    # Open-Meteo searches by name alone: "Kampala, Uganda" is looked up as "Kampala"
    found = _get(PLACES_URL + urlencode({'name': town.split(',')[0].strip(), 'count': 1}), opener).get('results')
    if not found:
        raise LookupError(town)
    place = found[0]
    now = _get(WEATHER_URL + urlencode({'latitude': place['latitude'], 'longitude': place['longitude'],
                                        'current': 'precipitation,weather_code'}), opener)['current']
    raining = int(now.get('weather_code', 0)) in RAIN_CODES or float(now.get('precipitation') or 0) > 0
    return raining, ', '.join(p for p in (place.get('name'), place.get('country')) if p)


class Weather:
    def __init__(self, config, on_change, look=look_up):
        self._config, self._on_change, self._look = config, on_change, look
        self._wake = threading.Event()
        self.raining = False
        self.place = ''
        self.error = ''
        self.checked_town = None

    def start(self):
        threading.Thread(target=self._loop, daemon=True).start()

    def refresh(self):
        self._wake.set()

    def check(self):
        """One look at the weather; returns how many seconds until the next."""
        town = clean_town(self._config.get('weather_city')) or ''
        raining, place, error, wait = False, '', '', EVERY
        if town:
            try:
                raining, place = self._look(town)
            except LookupError:
                error = "Couldn't find that town. Check the spelling."
            except Exception as e:
                print(f"Weather Error: {e}")
                error, wait = "Couldn't reach the weather service. Trying again later.", RETRY
        changed = raining != self.raining
        self.raining, self.place, self.error, self.checked_town = raining, place, error, town
        if changed:
            self._on_change()
        return wait

    def _loop(self):
        while True:
            self._wake.clear()
            wait = self.check()
            self._wake.wait(wait)
            time.sleep(0.2)
