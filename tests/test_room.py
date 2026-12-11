import tempfile
import unittest
from pathlib import Path
from unittest import mock

from lumi import app_api

ROOT = Path(__file__).resolve().parent.parent


class Room(unittest.TestCase):
    def test_progress_is_kept_and_only_sensible_data_accepted(self):
        with tempfile.TemporaryDirectory() as tmp, mock.patch.object(app_api, 'ROOM_PATH', Path(tmp) / 'room.json'):
            api = app_api.AppAPI.__new__(app_api.AppAPI)
            self.assertEqual(api.room_load(), '')
            self.assertTrue(api.room_save('{"dust": 5}'))
            for bad in ('[1]', 'nonsense', 5, '{"a": "' + 'x' * 200_000 + '"}'):
                self.assertFalse(api.room_save(bad))
            self.assertEqual(api.room_load(), '{"dust": 5}')

    def test_room_cannot_go_online(self):
        page = (ROOT / 'ui' / 'room' / 'index.html').read_text(encoding='utf-8')
        self.assertIn("connect-src 'none'", page)
        self.assertNotIn('<script src="http', page)
        self.assertFalse((ROOT / 'ui' / 'room' / 'js' / 'rooms-config.js').exists())
