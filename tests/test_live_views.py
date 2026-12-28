"""The island's live views: where a song is, the shape of the week, the next reminders and battery moments."""
import re
import tempfile
import unittest
from datetime import date, datetime, timedelta
from pathlib import Path
from unittest import mock

from lumi import focus
from lumi.media import track_time
from lumi.reminders import Reminders
from lumi.system import BatteryWatch

ROOT = Path(__file__).resolve().parent.parent


class SongTime(unittest.TestCase):
    def test_a_playing_song_gives_the_same_answer_as_it_plays(self):
        a = track_time(30, 200, 1000, True, 1000)
        b = track_time(30, 200, 1000, True, 1040, a['started'])
        self.assertEqual(a, b)
        self.assertEqual(a, {'length': 200, 'started': 970})

    def test_a_jump_moves_it_and_small_drift_does_not(self):
        self.assertEqual(track_time(31, 200, 1000, True, 1000, 970)['started'], 970)
        self.assertEqual(track_time(90, 200, 1000, True, 1000, 970)['started'], 910)

    def test_paused_stays_where_it_stopped(self):
        self.assertEqual(track_time(42, 200, 1000, False, 9000), {'length': 200, 'at': 42})

    def test_no_time_is_better_than_a_wrong_one(self):
        for args in ((0, 0, 1000, True, 1000), (300, 200, 1000, True, 1000), (10, 200, 1000, True, 5000), (0, 10 ** 9, 1000, True, 1000)):
            self.assertEqual(track_time(*args), {})


class Battery(unittest.TestCase):
    def run_through(self, *readings):
        watch = BatteryWatch()
        return [watch.update(*r) for r in readings]

    def test_plugging_in_and_out(self):
        self.assertEqual(self.run_through((60, True), (60, False), (59, False), (59, True)), [None, 'unplugged', None, 'plugged'])

    def test_each_low_warning_comes_once(self):
        self.assertEqual(self.run_through((21, False), (20, False), (19, False), (10, False), (9, False)), [None, 'low', None, 'low', None])

    def test_already_very_low_warns_once(self):
        self.assertEqual(self.run_through((8, False), (8, False)), ['low', None])

    def test_charging_again_resets_the_warning(self):
        self.assertEqual(self.run_through((20, False), (20, True), (20, False)), ['low', 'plugged', 'low'])

    def test_a_pc_without_a_battery_says_nothing(self):
        self.assertEqual(self.run_through((None, True), (None, True)), [None, None])


class Week(unittest.TestCase):
    def test_seven_days_oldest_first_with_empty_days(self):
        today = date.today()
        log = [{'date': today.isoformat(), 'time': '09:00', 'minutes': 25}, {'date': today.isoformat(), 'time': '10:00', 'minutes': 15},
               {'date': (today - timedelta(6)).isoformat(), 'time': '10:00', 'minutes': 45}, {'date': (today - timedelta(7)).isoformat(), 'time': '10:00', 'minutes': 99}]
        manager = focus.FocusManager(lambda *a: None)
        with mock.patch.object(manager, '_read', return_value=log):
            week = manager.week()
            self.assertEqual([d['minutes'] for d in week], [45, 0, 0, 0, 0, 0, 40])
            self.assertEqual(week[-1]['date'], today.isoformat())
            self.assertEqual(manager.day(), [{'end': '09:00', 'minutes': 25}, {'end': '10:00', 'minutes': 15}])


class Upcoming(unittest.TestCase):
    def test_soonest_first_with_far_ones_kept(self):
        with tempfile.TemporaryDirectory() as folder:
            r = Reminders(Path(folder) / 'r.json', lambda *a: None)
            now = datetime.now()
            for text, hours in (('later', 5), ('soon', 1), ('next week', 170)):
                r.add(text, now + timedelta(hours=hours))
            self.assertEqual([i['text'] for i in r.upcoming()], ['soon', 'later', 'next week'])  # the page needs it when its last hour comes


class Page(unittest.TestCase):
    def test_the_live_views_and_the_page_agree(self):
        html = (ROOT / 'ui/island.html').read_text(encoding='utf-8')
        js = (ROOT / 'ui/island-live.js').read_text(encoding='utf-8')
        api = (ROOT / 'lumi/api.py').read_text(encoding='utf-8')
        for ident in set(re.findall(r"\$\('([\w-]+)'\)", js)):
            self.assertIn(f'id="{ident}"', html, ident)
        for name in set(re.findall(r"call\('(\w+)'", js)):
            self.assertIn(f'def {name}(', api, name)
        self.assertNotIn('#010101', js)
        # The bubble's style only works when it follows the island
        self.assertLess(html.index('id="island"'), html.index('id="island-mini"'))


if __name__ == '__main__':
    unittest.main()
