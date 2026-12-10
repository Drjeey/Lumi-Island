import io
import json
import tempfile
import unittest
from pathlib import Path

from lumi.config import BASE_DIR
from lumi.usage import collect_claude, state, windows


class UsageTests(unittest.TestCase):
    def test_missing_invalid_and_expired_are_not_zero(self):
        self.assertEqual([], windows({}, 'codex', 100))
        for value in (None, True, -1, 101, float('nan')):
            self.assertEqual([], windows({'primary': {'used_percent': value, 'resets_at': 200}}, 'codex', 100))
        self.assertEqual([], windows({'primary': {'used_percent': 50, 'resets_at': 100}}, 'codex', 100))

    def test_codex_uses_newest_event_and_preserves_zero(self):
        with tempfile.TemporaryDirectory(dir=BASE_DIR) as folder:
            root = Path(folder)
            for index, used in [(0, 90), (1, 0)]:
                event = {'timestamp': f'2026-12-08T10:00:0{index}Z', 'payload': {'type': 'token_count', 'rate_limits': {
                    'primary': {'used_percent': used, 'window_minutes': 300, 'resets_at': 2_000_000_000}}}}
                (root / f'{index}.jsonl').write_text(json.dumps(event) + '\n', encoding='utf-8')
            result = state(root, root / 'missing', now=1_800_000_000)
            self.assertEqual(100, result['codex']['windows'][0]['remaining'])
            self.assertTrue(result['codex']['stale'])
            self.assertFalse(result['claude']['windows'])

    def test_claude_collects_only_allowance_and_low_warning(self):
        with tempfile.TemporaryDirectory(dir=BASE_DIR) as folder:
            path = Path(folder) / 'usage.json'
            data = {'session_id': 'private', 'rate_limits': {'five_hour': {'used_percentage': 95, 'resets_at': 2_000_000_000}}}
            output = io.StringIO()
            collect_claude(io.StringIO(json.dumps(data)), output, path)
            self.assertNotIn('private', path.read_text())
            self.assertIn('5% left', output.getvalue())
            result = state(Path(folder), path)
            self.assertTrue(result['claude']['low'])
            self.assertEqual(5, result['claude']['windows'][0]['remaining'])


if __name__ == '__main__':
    unittest.main()
