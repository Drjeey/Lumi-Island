import tempfile
import unittest
from datetime import date, timedelta
from pathlib import Path

from lumi import cards, config

TODAY = date(2026, 12, 10)
NOTES = '''Osmosis = movement of water across a membrane
Mitosis: one cell divides into two identical cells

Causes of the First World War
- militarism
- alliances

Photosynthesis is how green plants make their own food using light.
Lecture at 9:30 in room 4
https://example.com/page
'''


class Making(unittest.TestCase):
    def test_definitions_headings_and_sentences(self):
        made = dict(cards.make(NOTES))
        self.assertEqual(made['Osmosis'], 'movement of water across a membrane')
        self.assertEqual(made['Mitosis'], 'one cell divides into two identical cells')
        self.assertEqual(made['Causes of the First World War'], 'militarism\nalliances')
        self.assertIn('Finish this: Photosynthesis is how green plants…', made)
        self.assertEqual(len(made), 4)

    def test_definitions_under_a_heading_are_asked_one_at_a_time(self):
        self.assertEqual(len(cards.make('# Biology\ncell = unit of life\nDNA = genetic code')), 2)
        self.assertEqual(cards.make(''), [])


class Remembering(unittest.TestCase):
    def setUp(self):
        self.old, self.folder = config.DATA_DIR, tempfile.TemporaryDirectory()
        config.DATA_DIR = Path(self.folder.name)

    def tearDown(self):
        config.DATA_DIR = self.old
        self.folder.cleanup()

    def test_missed_cards_come_back_tomorrow_and_known_ones_wait_longer(self):
        deck = cards.session('a = first\nbee = second', 'note', today=TODAY)['cards']
        cards.mark(deck[0]['id'], False, TODAY)
        cards.mark(deck[1]['id'], True, TODAY)
        self.assertIsNone(cards.one(TODAY))
        self.assertEqual(cards.one(TODAY + timedelta(days=1))['id'], deck[0]['id'])
        cards.mark(deck[1]['id'], True, TODAY + timedelta(days=1))
        row = [r for r in cards._read() if r['id'] == deck[1]['id']][0]
        self.assertEqual((row['level'], row['due']), (2, '2026-12-14'))

    def test_corrections_keep_progress_and_removed_stays_removed(self):
        first = cards.session('a = wrong\nbee = second', 'note', today=TODAY)['cards']
        cards.mark(first[0]['id'], True, TODAY)
        cards.remove(first[1]['id'])
        again = cards.session('a = right\nbee = second', 'note', today=TODAY)
        self.assertEqual(again['total'], 1)
        self.assertEqual((again['cards'][0]['back'], again['cards'][0]['level']), ('right', 1))

    def test_saved_cards_are_used_when_the_note_is_empty(self):
        cards.session('a = first', 'note', today=TODAY)
        deck = cards.session('', 'note', today=TODAY)
        self.assertTrue(deck['saved'])
        self.assertEqual(deck['total'], 1)

    def test_damaged_file_is_not_overwritten(self):
        path = config.DATA_DIR / 'cards.json'
        path.write_text('{broken', encoding='utf-8')
        self.assertIsNone(cards.one(TODAY))
        with self.assertRaises(ValueError):
            cards.session('a = first', 'note')
        self.assertEqual(path.read_text(encoding='utf-8'), '{broken')


if __name__ == '__main__':
    unittest.main()
