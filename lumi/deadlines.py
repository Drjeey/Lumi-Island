"""Deadlines: a title and a day, kept on this PC and counted down on the resting island."""
import json
import os
import re
import threading
import uuid
from datetime import date, timedelta

from . import config

LIMIT = 50
EXAMPLE = 'Try: due Friday biology essay, or due 20 Dec maths exam'
_lock = threading.Lock()

_WEEKDAY = r'(?:mon(?:day)?|tue(?:s|sday)?|wed(?:nesday)?|thu(?:r|rs|rsday)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?)'
_MONTHS = ('jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec')
_MONTH = (r'(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t|tember)?'
          r'|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)')
_DAY = r'\d{1,2}(?:st|nd|rd|th)?'
_DATE = (rf'(?:today|tomorrow|(?:next )?{_WEEKDAY}|in \d{{1,3}} (?:days?|weeks?)|\d{{4}}-\d\d-\d\d'
         rf'|{_DAY} (?:of )?{_MONTH}(?: \d{{4}})?|{_MONTH} {_DAY}(?: \d{{4}})?)')


def _day(words, today):
    words = words.lower()
    if words in ('today', 'tomorrow'):
        return today + timedelta(days=words == 'tomorrow')
    if match := re.fullmatch(r'in (\d+) (day|week)s?', words):
        return today + timedelta(days=int(match[1]) * (7 if match[2] == 'week' else 1))
    if re.fullmatch(r'\d{4}-\d\d-\d\d', words):
        return date.fromisoformat(words)
    if match := re.fullmatch(rf'(next )?({_WEEKDAY})', words):
        ahead = (('mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun').index(match[2][:3]) - today.weekday()) % 7
        return today + timedelta(days=ahead or (7 if match[1] else 0))
    number = int(re.search(r'\d{1,2}', words)[0])
    month = _MONTHS.index(re.search(r'[a-z]{3,}', re.sub(r'\d+(?:st|nd|rd|th)?|\bof\b', '', words))[0][:3]) + 1
    year = re.search(r'\d{4}', words)
    if year:
        return date(int(year[0]), month, number)
    found = date(today.year, month, number)
    return found if found >= today else date(today.year + 1, month, number)


def parse(text, today=None):
    """"Friday biology essay" or "maths exam on 20 Dec" -> (day, title), else None."""
    text, today = ' '.join(str(text).split()), today or date.today()
    # The end is tried first, so a title starting with a day-like word ("SAT practice friday") survives
    for pattern, when, what in ((rf'(.+?)(?: (?:on|by|due))? ({_DATE})', 2, 1),
                                (rf'(?:(?:on|by) )?({_DATE})[:,]? (.+)', 1, 2)):
        match = re.fullmatch(pattern, text, re.I)
        if match:
            try:
                day = _day(match[when], today)
            except (ValueError, OverflowError):
                return None  # 31 February
            return (day, match[what]) if day >= today else None
    return None


def describe(day, today=None):
    left = (day - (today or date.today())).days
    return 'today' if left == 0 else 'tomorrow' if left == 1 else f'in {left} days' if left > 1 else 'overdue'


def _path():
    return config.DATA_DIR / 'deadlines.json'


def _read():
    """The saved list. A damaged file raises, so that saving never replaces it with an empty one."""
    try:
        rows = json.loads(_path().read_text(encoding='utf-8'))
    except FileNotFoundError:
        return []
    for row in rows:
        date.fromisoformat(row['date']), row['id'], row['title']
    return rows


def _write(rows):
    temporary = _path().with_suffix('.tmp')
    temporary.write_text(json.dumps(rows, ensure_ascii=False, indent=1), encoding='utf-8')
    os.replace(temporary, _path())


def load():
    """Soonest first, for showing."""
    try:
        return sorted(_read(), key=lambda row: row['date'])
    except (OSError, ValueError, KeyError, TypeError) as error:
        print(f'Deadline Read Error: {error}')
        return []


def add(title, day):
    title = ' '.join(str(title).split())[:80]
    day = date.fromisoformat(str(day))
    if not title:
        raise ValueError('Give the deadline a name.')
    if day < date.today():
        raise ValueError('Choose today or a later day.')
    with _lock:
        rows = _read()
        if len(rows) >= LIMIT:
            raise ValueError('Mark some deadlines done first.')
        row = {'id': uuid.uuid4().hex, 'title': title, 'date': day.isoformat()}
        _write(rows + [row])
    return row


def remove(ident):
    with _lock:
        rows = _read()
        _write([row for row in rows if row['id'] != ident])
