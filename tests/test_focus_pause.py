import tempfile
import time
import unittest
from pathlib import Path
from unittest import mock

from lumi import focus


class Pause(unittest.TestCase):
    def test_paused_time_is_not_counted(self):
        seen = []
        with tempfile.TemporaryDirectory() as tmp, mock.patch.object(focus, 'FOCUS_LOG_PATH', Path(tmp) / 'log.json'):
            manager = focus.FocusManager(lambda name, data: seen.append((name, data)))
            manager.start(25)
            time.sleep(0.2)
            manager.toggle_pause()
            self.assertTrue(manager.state()['paused'])
            left = seen[-1][1]['remaining']
            end = manager._end
            time.sleep(1.5)
            self.assertEqual(seen[-1][1]['remaining'], left)  # nothing ticks while paused
            manager.toggle_pause()
            self.assertGreater(manager._end - end, 1.4)
            self.assertFalse(manager.state()['paused'])
            manager.toggle_pause()
            manager._started -= 600  # ten minutes of real focus before this pause
            manager.stop()
            self.assertEqual(manager.today()['minutes'], 10)
            self.assertFalse(manager.paused)
