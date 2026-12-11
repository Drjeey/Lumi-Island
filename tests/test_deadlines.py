import tempfile
import unittest
from datetime import date, timedelta
from pathlib import Path

from lumi import config, deadlines

TODAY = date(2026, 12, 10)  # a Thursday


class Parsing(unittest.TestCase):
    def check(self, text, day, title):
        self.assertEqual(deadlines.parse(text, TODAY), (day, title))

    def test_ways_of_saying_a_day(self):
        self.check('friday biology essay', date(2026, 12, 11), 'biology essay')
        self.check('biology essay by Friday', date(2026, 12, 11), 'biology essay')
        self.check('thursday quiz', TODAY, 'quiz')
        self.check('next thursday quiz', date(2026, 12, 17), 'quiz')
        self.check('lab report tomorrow', date(2026, 12, 11), 'lab report')
        self.check('in 2 weeks project', date(2026, 12, 24), 'project')
        self.check('maths exam on 20 Dec', date(2026, 12, 20), 'maths exam')
        self.check('3rd January: history paper', date(2027, 1, 3), 'history paper')
        self.check('march 5 thesis', date(2027, 3, 5), 'thesis')
        self.check('2027-02-01 fees', date(2027, 2, 1), 'fees')
        self.check('SAT practice friday', date(2026, 12, 11), 'SAT practice')

    def test_refused(self):
        for text in ('biology essay', 'friday', '31 feb exam', '2020-01-01 old', ''):
            self.assertIsNone(deadlines.parse(text, TODAY), text)


class Saving(unittest.TestCase):
    def setUp(self):
        self.old, self.folder = config.DATA_DIR, tempfile.TemporaryDirectory()
        config.DATA_DIR = Path(self.folder.name)

    def tearDown(self):
        config.DATA_DIR = self.old
        self.folder.cleanup()

    def test_add_sorted_and_remove(self):
        later = date.today() + timedelta(days=9)
        deadlines.add('Exam', later.isoformat())
        first = deadlines.add('  Essay ', date.today().isoformat())
        self.assertEqual([r['title'] for r in deadlines.load()], ['Essay', 'Exam'])
        deadlines.remove(first['id'])
        self.assertEqual([r['title'] for r in deadlines.load()], ['Exam'])
        with self.assertRaises(ValueError):
            deadlines.add('Old', '2020-01-01')

    def test_damaged_file_is_not_overwritten(self):
        path = config.DATA_DIR / 'deadlines.json'
        path.write_text('{broken', encoding='utf-8')
        self.assertEqual(deadlines.load(), [])
        with self.assertRaises(ValueError):
            deadlines.add('Essay', date.today().isoformat())
        self.assertEqual(path.read_text(encoding='utf-8'), '{broken')


if __name__ == '__main__':
    unittest.main()
