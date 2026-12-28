import re
import tempfile
import unittest
from pathlib import Path
from unittest import mock

from lumi import app_api

ROOT = Path(__file__).resolve().parent.parent
UI = ROOT / 'ui'
REALMS = UI / 'dragons'


class DragonRealms(unittest.TestCase):
    def test_progress_is_kept_apart_from_other_saves(self):
        with tempfile.TemporaryDirectory() as tmp, mock.patch.object(app_api, 'DRAGONS_PATH', Path(tmp) / 'dragons.json'):
            api = app_api.AppAPI.__new__(app_api.AppAPI)
            self.assertEqual(api.dragons_load(), '')
            self.assertTrue(api.dragons_save('{"trust": 12}'))
            self.assertFalse(api.dragons_save('nonsense'))
            self.assertEqual(api.dragons_load(), '{"trust": 12}')
        paths = {app_api.ROOM_PATH, app_api.BATTLE_PATH, app_api.AQUA_PATH, app_api.DRAGONS_PATH}
        self.assertEqual(len(paths), 4)

    def test_it_cannot_go_online(self):
        self.assertIn("connect-src 'none'", (REALMS / 'index.html').read_text(encoding='utf-8'))
        for file in REALMS.rglob('*'):
            if file.suffix in ('.html', '.css', '.js'):
                self.assertNotRegex(file.read_text(encoding='utf-8'), r"(src|href)=.https?:|import .*https?:|url\(.?https?:", file.name)

    def test_every_file_it_names_is_there(self):
        page = (REALMS / 'index.html').read_text(encoding='utf-8')
        names = [REALMS / n for n in re.findall(r'(?:src|href)="([^"#:]+)"', page)]
        for script in (REALMS / 'js').glob('*.js'):
            names += [script.parent / n for n in re.findall(r"from '(\.[^']+)'", script.read_text(encoding='utf-8'))]
        self.assertGreater(len(names), 8)
        for name in names:
            self.assertTrue(name.resolve().is_file(), name)

    def test_home_offers_it_beside_the_old_dragon_world(self):
        home = (UI / 'app.html').read_text(encoding='utf-8')
        self.assertIn('data-world="dragons"', home)
        self.assertIn('data-world="roost"', home)
        self.assertIn("dragons: { key: 'lumiDragons'", (UI / 'app-home.js').read_text(encoding='utf-8'))
        self.assertTrue((UI / 'art' / 'worlds' / 'dragons.jpg').is_file())


if __name__ == '__main__':
    unittest.main()
