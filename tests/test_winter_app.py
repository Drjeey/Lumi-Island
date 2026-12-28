import importlib.util
import re
import tempfile
import unittest
from pathlib import Path
from unittest import mock

from lumi import app_api

ROOT = Path(__file__).resolve().parent.parent
UI = ROOT / 'ui'
WINTER = UI / 'winter'


class WinterlightRealms(unittest.TestCase):
    def test_progress_is_kept_apart_from_other_saves(self):
        with tempfile.TemporaryDirectory() as tmp, mock.patch.object(app_api, 'WINTER_PATH', Path(tmp) / 'winter.json'):
            api = app_api.AppAPI.__new__(app_api.AppAPI)
            self.assertEqual(api.winter_load(), '')
            self.assertTrue(api.winter_save('{"pattern": 1}'))
            self.assertFalse(api.winter_save('nonsense'))
            self.assertEqual(api.winter_load(), '{"pattern": 1}')
        paths = {app_api.ROOM_PATH, app_api.BATTLE_PATH, app_api.AQUA_PATH, app_api.DRAGONS_PATH, app_api.WINTER_PATH}
        self.assertEqual(len(paths), 5)

    def test_a_postcard_is_kept_as_a_picture_and_nothing_else_is(self):
        with tempfile.TemporaryDirectory() as tmp, mock.patch.object(app_api, 'PICTURES', Path(tmp)):
            api = app_api.AppAPI.__new__(app_api.AppAPI)
            path = Path(api.winter_photo('data:image/jpeg;base64,/9j/4A=='))
            self.assertEqual(path.parent, Path(tmp))
            self.assertEqual(path.read_bytes(), b'\xff\xd8\xff\xe0')
            for bad in ('', None, 'data:text/html;base64,PGI+', 'data:image/png;base64,***', 'data:image/png;base64,'):
                self.assertEqual(api.winter_photo(bad), '')
            self.assertEqual(len(list(Path(tmp).iterdir())), 1)

    def test_it_cannot_go_online(self):
        self.assertIn("connect-src 'none'", (WINTER / 'index.html').read_text(encoding='utf-8'))
        for file in WINTER.rglob('*'):
            if file.suffix in ('.html', '.css', '.js'):
                self.assertNotRegex(file.read_text(encoding='utf-8'), r"(src|href)=.https?:|import .*https?:|url\(.?https?:", file.name)

    def test_the_sleigh_physics_may_run_and_is_only_fetched_for_a_ride(self):
        self.assertIn("script-src 'self' 'wasm-unsafe-eval'", (WINTER / 'index.html').read_text(encoding='utf-8'))
        for script in (WINTER / 'js').glob('*.js'):
            self.assertNotRegex(script.read_text(encoding='utf-8'), r"from '\./sleigh\.js'", script.name)
        self.assertIn("import('./sleigh.js')", (WINTER / 'js' / 'main.js').read_text(encoding='utf-8'))

    def test_every_file_it_names_is_there(self):
        page = (WINTER / 'index.html').read_text(encoding='utf-8')
        names = [WINTER / n for n in re.findall(r'(?:src|href)="([^"#:]+)"', page)]
        for script in (WINTER / 'js').glob('*.js'):
            names += [script.parent / n for n in re.findall(r"from '(\.[^']+)'", script.read_text(encoding='utf-8'))]
        self.assertGreater(len(names), 8)
        for name in names:
            self.assertTrue(name.resolve().is_file(), name)

    def test_the_web_copy_holds_the_whole_game_and_nothing_else(self):
        spec = importlib.util.spec_from_file_location('make_winter_site', ROOT / 'design' / 'make_winter_site.py')
        site = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(site)
        with tempfile.TemporaryDirectory() as tmp:
            out = site.build(Path(tmp) / 'site')
            names = {p.relative_to(out).as_posix() for p in out.rglob('*') if p.is_file()}
            page = (out / 'winter' / 'index.html').read_text(encoding='utf-8')
        for script in (WINTER / 'js').rglob('*.js'):
            self.assertIn(script.relative_to(UI).as_posix(), names)
        self.assertIn('battle/vendor/jolt-physics.wasm-compat.js', names)
        self.assertFalse([n for n in names if n.endswith(('.py', '.json', '.md', '.map')) or 'tmp' in n])
        self.assertIn('og:image', page)
        self.assertIn("manifest-src 'self'", page)
        self.assertTrue({'winter/app.webmanifest', 'winter/icon-180.png', 'winter/icon-512.png'} <= names)
        self.assertIn(site.SITE, (WINTER / 'js' / 'gift.js').read_text(encoding='utf-8'))

    def test_the_support_numbers_and_name_match_the_rest_of_lumi(self):
        from lumi.api import SUPPORT_NUMBERS
        script = (WINTER / 'js' / 'thanks.js').read_text(encoding='utf-8')
        self.assertEqual(sorted(re.findall(r"'(\+\d{9,})'", script)), sorted(SUPPORT_NUMBERS.values()))
        for place in ('README.md', 'SUPPORT.md', 'ui/app.html', 'ui/room/js/support.js', 'ui/winter/js/thanks.js'):
            text = (ROOT / place).read_text(encoding='utf-8')
            self.assertEqual(set(re.findall(r'[\d,]+ (?:KES|UGX)', text)), {'500 KES', '10,000 UGX'}, place)
        self.assertIn('Jeremy Kasule', (WINTER / 'index.html').read_text(encoding='utf-8'))
        self.assertIn('Jeremy Kasule', (ROOT / 'LICENSE').read_text(encoding='utf-8'))

    def test_home_offers_it(self):
        home = (UI / 'app.html').read_text(encoding='utf-8')
        self.assertIn('data-world="winter"', home)
        self.assertIn("winter: { key: 'lumiWinter'", (UI / 'app-home.js').read_text(encoding='utf-8'))
        self.assertTrue((UI / 'art' / 'worlds' / 'winter.jpg').is_file())

    def test_the_player_never_needs_words_from_another_brand(self):
        for file in (WINTER / 'js').glob('*.js'):
            self.assertNotRegex(file.read_text(encoding='utf-8'), r'(?i)coucou|mochi', file.name)

    def test_every_element_the_script_asks_for_exists(self):
        page = (WINTER / 'index.html').read_text(encoding='utf-8')
        ids = set(re.findall(r'id="([^"]+)"', page))
        script = (WINTER / 'js' / 'main.js').read_text(encoding='utf-8')
        for name in set(re.findall(r"\$\('([^']+)'\)", script)):
            self.assertIn(name, ids)


if __name__ == '__main__':
    unittest.main()
