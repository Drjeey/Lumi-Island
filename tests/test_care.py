import unittest
from types import SimpleNamespace

from lumi.bond import snack_for
from lumi.window import IslandController


class Snacks(unittest.TestCase):
    def test_what_a_session_earns(self):
        self.assertEqual(snack_for(5), '')
        self.assertEqual(snack_for(15), 'strawberry')
        self.assertEqual(snack_for(45), 'cake')
        self.assertEqual(snack_for(25, 'cake'), 'cake')  # a waiting cake isn't swapped for less
        self.assertEqual(snack_for(1, 'strawberry'), 'strawberry')


class FinishedSession(unittest.TestCase):
    def finish(self, minutes, **config):
        pushed = []

        class Settings(dict):
            def save(self):
                pass

        ctrl = SimpleNamespace(config=Settings(config), award=lambda kind: None, push=lambda *a: pushed.append(a))
        IslandController._focus_completed(ctrl, minutes)
        return ctrl.config.get('snack', ''), pushed

    def test_snack_reaches_the_island(self):
        self.assertEqual(self.finish(25), ('strawberry', [('snack', {'snack': 'strawberry'})]))
        self.assertEqual(self.finish(1), ('', []))
        self.assertEqual(self.finish(60, snacks=False), ('', []))
