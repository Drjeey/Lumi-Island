"""Multiple-choice questions from your own notes. The AI writes them; this checks what came back."""
import json
import random

COUNT = 5
SHORTEST = 80  # characters of notes: below this there is nothing to ask about
INSTRUCTION = (f'Write up to {COUNT} multiple-choice revision questions that can be answered from the source alone. '
               'Reply with only a JSON array, no other text. Each item: {"question": "...", "options": ["four short, '
               'different answers"], "answer": index of the right option from 0, "why": "one sentence from the source"}. '
               'Write in the language of the source.')


def _clean(value, limit):
    return ' '.join(value.split())[:limit] if isinstance(value, str) else ''


def parse(reply):
    """The usable questions in the AI's reply, options shuffled (models favour one position)."""
    text = str(reply)
    try:
        rows = json.loads(text[text.index('['):text.rindex(']') + 1])
    except ValueError:
        rows = []
    questions = []
    for row in rows if isinstance(rows, list) else []:
        if not isinstance(row, dict) or not isinstance(row.get('options'), list):
            continue
        question = _clean(row.get('question'), 300)
        options = [_clean(option, 120) for option in row['options']]
        answer = row.get('answer')
        if (not question or len(options) != 4 or not all(options) or len(set(options)) != 4
                or type(answer) is not int or not 0 <= answer < 4):
            continue
        right = options[answer]
        random.shuffle(options)
        questions.append({'question': question, 'options': options, 'answer': options.index(right),
                          'why': _clean(row.get('why'), 300)})
    if not questions:
        raise ValueError("The AI didn't send back usable questions. Try again.")
    return questions[:COUNT]
