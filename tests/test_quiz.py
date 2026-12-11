import json
import unittest

from lumi import quiz

ROW = {'question': 'What do plants release?', 'options': ['Oxygen', 'Iron', 'Salt', 'Sand'], 'answer': 0, 'why': 'It says so.'}


class QuizReplies(unittest.TestCase):
    def test_reads_fenced_json_and_keeps_the_right_answer_after_shuffling(self):
        for _ in range(20):
            made = quiz.parse('Here you go:\n```json\n' + json.dumps([ROW]) + '\n```')
            self.assertEqual(made[0]['options'][made[0]['answer']], 'Oxygen')
            self.assertEqual(sorted(made[0]['options']), sorted(ROW['options']))

    def test_drops_bad_items_and_caps_the_count(self):
        bad = [dict(ROW, answer=4), dict(ROW, options=['a', 'b']), dict(ROW, options=['a', 'a', 'b', 'c']),
               dict(ROW, question=''), dict(ROW, answer='0'), 'text']
        self.assertEqual(len(quiz.parse(json.dumps(bad + [ROW] * 9))), quiz.COUNT)
        for reply in (json.dumps(bad), 'no questions here', '{"question": 1}', '[1, 2'):
            with self.assertRaises(ValueError):
                quiz.parse(reply)


if __name__ == '__main__':
    unittest.main()
