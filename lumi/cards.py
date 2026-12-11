"""Recall cards made from your own notes, on this PC with no AI. Missed ones come back the next day."""
import hashlib
import json
import os
import re
import threading
from datetime import date, timedelta

from . import config

LIMIT = 1000
GAPS = (1, 3, 7, 14, 30)  # days until a card you knew comes back
_lock = threading.Lock()
_BULLET = re.compile(r'^(?:[-*•▪‣]\s+|\d{1,2}[.)]\s+)')
# "term = meaning", "term: meaning", "term - meaning"; the spaces keep times and web addresses out
_DEFINITION = re.compile(r'^([^=:]{1,60}?)\s*(?:=|:\s|\s[-–—]\s)\s*(.{2,})$')


def _definition(line):
    match = _DEFINITION.match(line)
    if match and len(match[1].split()) <= 8:
        return match[1].strip(), match[2].strip()
    return None


def _is_heading(line, following, starts_block):
    if line.startswith('#'):
        return True
    if not following or len(line.split()) > 8 or line[-1] in '.!?;,' or _BULLET.match(line):
        return False
    return line.endswith(':') or (starts_block and not _definition(line))


def make(text):
    """(front, back) pairs: definitions, headings with what is under them, and sentences to finish."""
    lines = [line.strip() for line in str(text).splitlines()] + ['']
    pairs, heading, body = [], None, []

    def close():
        nonlocal heading, body
        if heading and body:
            found = [_definition(line) for line in body]
            if all(found):
                pairs.extend(found)  # a list of definitions is better asked one at a time
            else:
                pairs.append((heading, '\n'.join(body)))
        heading, body = None, []

    for index, line in enumerate(lines):
        if not line:
            close()
        elif _is_heading(line, lines[index + 1], index == 0 or not lines[index - 1] or line.startswith('#')):
            close()
            heading = line.strip('#: ')
        else:
            line = _BULLET.sub('', line)
            if heading:
                body.append(line)
            elif found := _definition(line):
                pairs.append(found)
            else:
                for sentence in re.split(r'(?<=[.!?])\s+', line):
                    words = sentence.split()
                    if len(words) >= 8:
                        start = ' '.join(words[:max(3, min(6, len(words) // 2))])
                        pairs.append((f'Finish this: {start}…', sentence))
    unique = {}
    for front, back in pairs:
        unique.setdefault(front.lower(), (front[:160], back[:600]))
    return list(unique.values())[:100]


def _path():
    return config.DATA_DIR / 'cards.json'


def _read():
    """The saved cards. A damaged file raises, so that saving never replaces it with an empty one."""
    try:
        rows = json.loads(_path().read_text(encoding='utf-8'))
    except FileNotFoundError:
        return []
    for row in rows:
        row['id'], row['front'], row['back'], row['source'], row['level'], row['due']
    return rows


def _write(rows):
    temporary = _path().with_suffix('.tmp')
    temporary.write_text(json.dumps(rows[-LIMIT:], ensure_ascii=False), encoding='utf-8')
    os.replace(temporary, _path())


def _pick(rows, today, limit):
    """Missed and due cards first, then ones never tried."""
    due = sorted((r for r in rows if r['due'] and r['due'] <= today), key=lambda r: (r['level'], r['due']))
    return (due + [r for r in rows if not r['due']])[:limit]


def session(text, source, limit=5, today=None):
    """Saves the cards in these notes, keeping your progress, and picks a few to ask."""
    today = (today or date.today()).isoformat()
    made = {hashlib.sha1(f'{source}\n{front.lower()}'.encode('utf-8')).hexdigest()[:16]: (front, back)
            for front, back in make(text)}
    with _lock:
        rows = _read()
        known = {row['id']: row for row in rows}
        for ident, (front, back) in made.items():
            if ident in known:
                known[ident]['back'] = back  # you corrected your notes
            else:
                rows.append({'id': ident, 'source': source, 'front': front, 'back': back, 'level': 0, 'due': None})
        if made:
            _write(rows)
    live = [row for row in rows if not row.get('hidden')]
    # These notes, plus anything from the same place that is due; with no cards here, whatever is saved
    pool = [r for r in live if r['id'] in made or (r['source'] == source and r['due'] and r['due'] <= today)] if made else live
    chosen = _pick(pool, today, limit) or sorted(pool, key=lambda r: r['due'] or '')[:limit]
    return {'cards': chosen, 'total': len(pool), 'saved': not made}


def one(today=None):
    """A single card to ask after Focus, or None."""
    today = (today or date.today()).isoformat()
    try:
        rows = _read()
    except (OSError, ValueError, KeyError, TypeError) as error:
        print(f'Card Read Error: {error}')
        return None
    found = _pick([row for row in rows if not row.get('hidden')], today, 1)
    return found[0] if found else None


def mark(ident, knew, today=None):
    today = today or date.today()
    with _lock:
        rows = _read()
        for row in rows:
            if row['id'] == ident:
                row['level'] = row['level'] + 1 if knew else 0
                days = GAPS[min(row['level'], len(GAPS)) - 1] if knew else 1
                row['due'] = (today + timedelta(days=days)).isoformat()
        _write(rows)


def remove(ident):
    """Hidden, not deleted: the same line in your notes must not bring it back."""
    with _lock:
        rows = _read()
        for row in rows:
            if row['id'] == ident:
                row['hidden'] = True
        _write(rows)
