import re
import tempfile
import unittest
from pathlib import Path
from unittest import mock

from lumi import app_api

ROOT = Path(__file__).resolve().parent.parent
UI = ROOT / 'ui'


class AquaAdventures(unittest.TestCase):
    def test_progress_is_kept_apart_from_other_saves(self):
        with tempfile.TemporaryDirectory() as tmp, mock.patch.object(app_api, 'AQUA_PATH', Path(tmp) / 'aqua.json'):
            api = app_api.AppAPI.__new__(app_api.AppAPI)
            self.assertEqual(api.aqua_load(), '')
            self.assertTrue(api.aqua_save('{"found": [1, 4]}'))
            self.assertFalse(api.aqua_save('nonsense'))
            self.assertFalse(api.aqua_save('[1]'))
            self.assertEqual(api.aqua_load(), '{"found": [1, 4]}')
        self.assertEqual(len({app_api.ROOM_PATH, app_api.BATTLE_PATH, app_api.AQUA_PATH}), 3)

    def test_it_cannot_go_online(self):
        page = (UI / 'aqua' / 'index.html').read_text(encoding='utf-8')
        self.assertIn("connect-src 'none'", page)
        for file in (UI / 'aqua').rglob('*'):
            if file.suffix in ('.html', '.css', '.js'):
                self.assertNotRegex(file.read_text(encoding='utf-8'), r"(src|href)=.https?:|import .*https?:|url\(.?https?:", file.name)

    def test_every_file_it_names_is_there(self):
        page = (UI / 'aqua' / 'index.html').read_text(encoding='utf-8')
        names = [UI / 'aqua' / n for n in re.findall(r'(?:src|href)="([^"#:]+)"', page)]
        for script in (UI / 'aqua' / 'js').glob('*.js'):
            names += [script.parent / n for n in re.findall(r"from '(\.[^']+)'", script.read_text(encoding='utf-8'))]
        self.assertGreater(len(names), 10)
        for name in names:
            self.assertTrue(name.resolve().is_file(), name)

    def test_home_offers_both_places(self):
        home = (UI / 'app.html').read_text(encoding='utf-8')
        script = (UI / 'app-home.js').read_text(encoding='utf-8')
        for name in ('battle', 'aqua'):
            self.assertIn(f'data-world="{name}"', home)
            self.assertIn(f"{name}: {{ key: 'lumi{name.capitalize()}'", script)
            self.assertTrue(callable(getattr(app_api.AppAPI, name + '_load')))
            self.assertTrue(callable(getattr(app_api.AppAPI, name + '_save')))
        self.assertTrue((UI / 'art' / 'worlds' / 'aqua.jpg').is_file())


if __name__ == '__main__':
    unittest.main()
