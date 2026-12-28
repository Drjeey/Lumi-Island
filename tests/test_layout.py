"""Where Lumi sits: the setting is checked, saved and sent to the island."""
import unittest
from unittest import mock

from lumi import config
from lumi.window import IslandController


class LayoutTest(unittest.TestCase):
    def setUp(self):
        self.c = mock.Mock(config=mock.MagicMock(), PREF_KEYS=IslandController.PREF_KEYS, BOND_KEYS=IslandController.BOND_KEYS)

    def test_usual_layout_is_the_default(self):
        self.assertEqual(config.DEFAULT_CONFIG['lumi_layout'], 'under')
        self.assertIs(config.EDITABLE['lumi_layout'], str)

    def test_choice_is_saved_and_sent(self):
        self.assertIsNone(IslandController.apply_setting(self.c, 'lumi_layout', 'pill'))
        self.c.config.__setitem__.assert_called_once_with('lumi_layout', 'pill')
        self.c.config.save.assert_called_once()
        self.c.push.assert_called_once_with('prefs', self.c.prefs())

    def test_unknown_choice_is_refused(self):
        self.assertTrue(IslandController.apply_setting(self.c, 'lumi_layout', 'sideways'))
        self.c.config.save.assert_not_called()


if __name__ == '__main__':
    unittest.main()
