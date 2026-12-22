import re
import runpy
import tempfile
import unittest
from pathlib import Path
from unittest import mock

from lumi import app_api

ROOT = Path(__file__).resolve().parent.parent


class BattleRealm(unittest.TestCase):
    def test_settings_are_kept(self):
        with tempfile.TemporaryDirectory() as tmp, mock.patch.object(app_api, 'BATTLE_PATH', Path(tmp) / 'battle.json'):
            api = app_api.AppAPI.__new__(app_api.AppAPI)
            self.assertEqual(api.battle_load(), '')
            self.assertTrue(api.battle_save('{"wins": 2}'))
            self.assertFalse(api.battle_save('nonsense'))
            self.assertEqual(api.battle_load(), '{"wins": 2}')

    def test_realm_cannot_go_online_and_is_offered_on_home(self):
        page = (ROOT / 'ui' / 'battle' / 'index.html').read_text(encoding='utf-8')
        self.assertIn("connect-src 'none'", page)
        self.assertNotIn('src="http', page)
        self.assertIn('data-world="battle"', (ROOT / 'ui' / 'app.html').read_text(encoding='utf-8'))

    def test_every_island_skin_has_a_3d_look_in_its_own_colour(self):
        from lumi import config
        looks = (ROOT / 'ui' / 'battle' / 'js' / 'skins.js').read_text(encoding='utf-8')
        for key, skin in config.SKINS.items():
            entry = re.search(rf"^    {key}: \['[^']+', 0x([0-9A-F]{{6}}),", looks, re.M)
            self.assertIsNotNone(entry, key)
            colour = skin.get('color') or skin.get('colour')
            if isinstance(colour, str):
                self.assertEqual('#' + entry.group(1), colour.upper(), key)

    def test_wardrobe_shapes_match_the_room(self):
        out = ROOT / 'ui' / 'battle' / 'js' / 'wardrobe-items.js'
        kept = out.read_text(encoding='utf-8')
        with mock.patch.object(Path, 'write_text') as write, mock.patch('builtins.print'):
            runpy.run_path(str(ROOT / 'design' / 'make_battle_wardrobe.py'), run_name='__main__')
        self.assertEqual(write.call_args[0][0], kept, 'run: python design/make_battle_wardrobe.py')


if __name__ == '__main__':
    unittest.main()
