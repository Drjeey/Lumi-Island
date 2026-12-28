"""Reminders: "remind me in 20 minutes to call mum". Kept in reminders.json on this PC, nothing is sent anywhere.

A reminder stays until you answer it (Done, or Snooze). While it's due, the island is told again every few seconds,
so one that arrives during a guide, a full-screen app or a restart is shown as soon as it can be. Times are checked
against the clock, so a reminder that fell due while the PC slept appears when it wakes."""
import json
import os
import re
import threading
import time
import uuid
from datetime import datetime, timedelta

MAX_REMINDERS = 50
RECURRENCES = ('none', 'daily', 'weekdays', 'weekly')


def next_occurrence(item, now):
    """Next civil-time occurrence; missed repeats never build up a backlog."""
    base = datetime.fromtimestamp(item.get('scheduled_due', item['due']))
    candidate = datetime.combine(max(base.date(), now.date()), base.time())
    for _ in range(8):
        valid = item.get('repeat') == 'daily' or (item.get('repeat') == 'weekdays' and candidate.weekday()<5) or (item.get('repeat') == 'weekly' and candidate.weekday()==base.weekday())
        if valid and candidate>now:return candidate.timestamp()
        candidate += timedelta(days=1)
    raise ValueError('Unknown recurrence.')
MAX_TEXT = 200
MAX_AHEAD = timedelta(days=366)
REPEAT_SECONDS = 15   # how often the island is told again about a reminder that's still waiting
SNOOZE_MINUTES = 10
DEFAULT_TEXT = 'Reminder'

# --- reading the time out of what was typed ---
_UNIT = r'(?:seconds?|secs?|s|minutes?|mins?|m|hours?|hrs?|h|days?|d)'
_PART = rf'\d{{1,4}}\s*{_UNIT}'
_DURATION = rf'(?:in\s+)?(?P<duration>{_PART}(?:(?:\s*,\s*|\s+and\s+|\s*){_PART})*)'
_AMPM = r'(?P<ampm>[ap]\.?m\.?)'
_DAY = r'(?P<day{n}>today|tonight|tomorrow)'
# "at 9", "at 3pm", "tomorrow at 09:30"; without "at" a time needs a colon or am/pm, so a plain number isn't one
_CLOCK = (rf'(?:{_DAY.format(n=1)}\s+)?'
          rf'(?:at\s+(?P<h1>\d{{1,2}})(?:[:.](?P<m1>\d\d))?\s*(?P<ap1>[ap]\.?m\.?)?'
          rf'|(?P<h2>\d{{1,2}})(?:(?:[:.](?P<m2>\d\d))\s*(?P<ap2>[ap]\.?m\.?)?|\s*(?P<ap3>[ap]\.?m\.?)))'
          rf'(?:\s+{_DAY.format(n=2)})?')
_ISO = r'(?:on\s+|at\s+)?(?P<date>\d{4}-\d\d-\d\d)[ T](?P<h>\d\d):(?P<m>\d\d)'
_PATTERNS = (('iso', _ISO), ('clock', _CLOCK), ('duration', _DURATION), ('tomorrow', r'tomorrow'))


def _duration(match):
    seconds = 0
    for amount, unit in re.findall(rf'(\d+)\s*({_UNIT})', match['duration'], re.I):
        unit = unit.lower()
        size = 86400 if unit.startswith('d') else 3600 if unit.startswith('h') else 60 if unit.startswith('m') else 1
        seconds += int(amount) * size
    return timedelta(seconds=seconds) if 0 < seconds <= MAX_AHEAD.total_seconds() else None


def _clock(match, now):
    digits = match['h1'] or match['h2']
    hour, minute = int(digits), int(match['m1'] or match['m2'] or 0)
    suffix = (match['ap1'] or match['ap2'] or match['ap3'] or '').lower().replace('.', '')
    day = (match['day1'] or match['day2'] or '').lower()
    if minute > 59 or hour > 23 or (suffix and not 1 <= hour <= 12):
        return None
    if suffix:
        hours = [hour % 12 + (12 if suffix == 'pm' else 0)]
    elif day == 'tonight':
        hours = [hour % 12 + 12 if hour <= 12 else hour]
    elif 1 <= hour <= 12 and not digits.startswith('0'):
        hours = sorted({hour % 12, hour % 12 + 12} if hour < 12 else {12, 0})  # "at 5": whichever comes next
    else:
        hours = [hour]
    at = lambda date, h: datetime(date.year, date.month, date.day, h, minute)
    if day == 'tomorrow':
        if len(hours) > 1:  # "tomorrow at 9" is the morning, "tomorrow at 3" the afternoon
            hours = [hour if 7 <= hour <= 12 else hour + 12]
        return at(now + timedelta(days=1), hours[0])
    later = [at(now, h) for h in hours if at(now, h) > now]
    if later:
        return min(later)
    if day:  # "today" or "tonight", and that has passed
        return None
    morning = hour % 12 if len(hours) > 1 and hour < 12 else min(hours)
    return at(now + timedelta(days=1), morning)


def _due(kind, match, now):
    if kind == 'duration':
        delta = _duration(match)
        return now + delta if delta else None
    if kind == 'tomorrow':
        return datetime(now.year, now.month, now.day, 9) + timedelta(days=1)
    try:
        if kind == 'iso':
            due = datetime.strptime(f"{match['date']} {match['h']}:{match['m']}", '%Y-%m-%d %H:%M')
        else:
            due = _clock(match, now)
    except ValueError:
        return None
    return due if due and now < due <= now + MAX_AHEAD else None


def parse(text, now=None):
    """(when it's due, what to remind you of) from "20m stretch", "me at 3pm to call mum" or "call mum in an hour";
    None if there's no time in it that can be used."""
    now = now or datetime.now()
    body = ' '.join(str(text or '').split())
    body = re.sub(r'^(?:remind\s+)?(?:me\b\s*)?', '', body, flags=re.I)
    body = re.sub(r'\bin half an hour\b', 'in 30 minutes', body, flags=re.I)
    body = re.sub(r'\bin (?:a|an) (second|minute|hour|day)\b', r'in 1 \1', body, flags=re.I)
    found = None
    for kind, pattern in _PATTERNS:  # a time at the start
        match = re.match(rf'(?:{pattern})(?=$|[\s,:])', body, re.I)
        if match:
            found = (kind, match, body[match.end():])
            break
    if not found:
        bare = re.match(r'(\d{1,4})(?=$|\s)', body)  # "remind 20 stretch": minutes
        if bare:
            minutes = int(bare[1])
            if not 0 < minutes <= MAX_AHEAD.total_seconds() // 60:
                return None
            return now + timedelta(minutes=minutes), _message(body[bare.end():])
        for kind, pattern in _PATTERNS:  # a time at the end; a duration there needs its "in"
            pattern = pattern.replace(r'(?:in\s+)?(?P<duration>', r'in\s+(?P<duration>')
            match = re.search(rf'(?:^|(?<=\s))(?:{pattern})[.!]?$', body, re.I)
            if match:
                found = (kind, match, body[:match.start()])
                break
    if not found:
        return None
    kind, match, rest = found
    due = _due(kind, match, now)
    return (due, _message(rest)) if due else None


def _message(rest):
    rest = re.sub(r'^[\s,:\-]*(?:(?:to|that|about)\b)?\s*', '', rest, flags=re.I).strip(' ,;:-')
    return rest[:MAX_TEXT] or DEFAULT_TEXT


def parse_when(when, now=None):
    """The moment a time on its own describes ("in 20 minutes", "at 15:30", "2026-12-01 09:00"), or None."""
    found = parse(when, now)
    return found[0] if found and found[1] == DEFAULT_TEXT else None


def describe(due, now=None):
    """"15:30", "tomorrow 09:00" or "Tue 1 Dec 09:00"."""
    now = now or datetime.now()
    clock = due.strftime('%H:%M')
    if due.date() == now.date():
        return clock
    if due.date() == (now + timedelta(days=1)).date():
        return f'tomorrow {clock}'
    return f"{due.strftime('%a')} {due.day} {due.strftime('%b')} {clock}"


class Reminders:
    def __init__(self, path, push, clock=time.time):
        self._path, self._push, self._clock = path, push, clock
        self._lock = threading.RLock()
        self._items = self._load()
        self._told = (None, 0.0)  # the reminder the island heard about last, and when

    # --- the file ---
    def _load(self):
        if not self._path.exists():
            return []
        try:
            data = json.loads(self._path.read_text(encoding='utf-8'))
            return [{'id': str(i['id']), 'text': str(i['text'])[:MAX_TEXT], 'due': float(i['due']),
                     'repeat': i.get('repeat') if i.get('repeat') in RECURRENCES else 'none',
                     'paused': i.get('paused') is True, 'scheduled_due':float(i.get('scheduled_due',i['due']))}
                    for i in data][:MAX_REMINDERS]
        except Exception as e:
            print(f"Reminders Load Error: {e}")
            try:  # keep the unreadable file rather than write over it
                os.replace(self._path, self._path.with_name(self._path.name + '.bak'))
            except OSError:
                pass
            return []

    def _save(self, items):
        tmp = self._path.with_name(self._path.name + '.tmp')
        with open(tmp, 'w', encoding='utf-8') as f:
            json.dump(items, f, indent=1)
            f.flush()
            os.fsync(f.fileno())
        os.replace(tmp, self._path)
        self._items = items  # only once it's on disk: what's shown is what will survive a restart
        if self.on_change:  # on its own thread: telling the page takes a moment, and this may hold the lock
            threading.Thread(target=self.on_change, daemon=True).start()

    on_change = None  # set by the controller: a reminder was added, moved or removed

    # --- changes ---
    def add(self, text, due, repeat='none'):
        """Saves a reminder. Raises ValueError when there are too many, OSError if it couldn't be written."""
        with self._lock:
            if repeat not in RECURRENCES:raise ValueError('Choose daily, weekdays, weekly, or once.')
            if repeat=='weekdays' and due.weekday()>=5:raise ValueError('Choose a weekday for the first occurrence.')
            if len(self._items) >= MAX_REMINDERS:
                raise ValueError(f'You already have {MAX_REMINDERS} reminders.')
            item = {'id': uuid.uuid4().hex[:12], 'text': ' '.join(str(text).split())[:MAX_TEXT] or DEFAULT_TEXT,
                    'due': due.timestamp(), 'scheduled_due':due.timestamp(), 'repeat':repeat, 'paused':False}
            self._save(sorted(self._items + [item], key=lambda i: i['due']))
            return dict(item)

    def pending(self, include_paused=False):
        with self._lock:
            return [dict(i) for i in self._items if include_paused or not i.get('paused')]

    def upcoming(self, limit=12):
        """The next ones, soonest first, for the island's countdown and the dashboard's line of the day."""
        now = self._clock()
        rows = sorted((i for i in self.pending() if i['due'] > now), key=lambda i: i['due'])
        return [{'id': i['id'], 'text': i['text'], 'due': i['due']} for i in rows[:limit]]

    def remove(self, ident):
        """Done with it, or cancelled. True if it was there."""
        with self._lock:
            kept = [i for i in self._items if i['id'] != ident]
            if len(kept) == len(self._items):
                return False
            self._save(kept)
            return True

    def complete(self, ident):
        with self._lock:
            item=next((i for i in self._items if i['id']==ident),None)
            if not item:return False
            if item.get('repeat','none')=='none':return self.remove(ident)
            items=[dict(i) for i in self._items]
            for row in items:
                if row['id']==ident:
                    row['due']=row['scheduled_due']=next_occurrence(row,datetime.fromtimestamp(self._clock()))
            self._save(sorted(items,key=lambda i:i['due']));return True

    def pause(self, ident, paused):
        with self._lock:
            items=[dict(i) for i in self._items]
            for row in items:
                if row['id']==ident:
                    row['paused']=paused is True
                    if not row['paused'] and row.get('repeat','none')!='none' and row['due']<=self._clock():
                        row['due']=row['scheduled_due']=next_occurrence(row,datetime.fromtimestamp(self._clock()))
                    self._save(items);return True
            return False

    def snooze(self, ident, minutes=SNOOZE_MINUTES):
        if not isinstance(minutes,(int,float)) or not 1<=minutes<=10080:raise ValueError('Snooze between 1 minute and 7 days.')
        with self._lock:
            items = [dict(i) for i in self._items]
            for item in items:
                if item['id'] == ident:
                    item['due'] = self._clock() + minutes * 60
                    self._save(sorted(items, key=lambda i: i['due']))
                    return True
            return False

    # --- telling the island ---
    def tick(self):
        """Tells the island about the oldest reminder that's due: at once when it's new, then every few seconds."""
        now = self._clock()
        with self._lock:
            due = [i for i in self._items if i['due'] <= now and not i.get('paused')]
        if not due:
            self._told = (None, 0.0)
            return
        first = due[0]
        if self._told[0] == first['id'] and now - self._told[1] < REPEAT_SECONDS:
            return
        self._told = (first['id'], now)
        self._push('reminder', {'id': first['id'], 'text': first['text'], 'more': len(due) - 1,
                                'when': describe(datetime.fromtimestamp(first['due']), datetime.fromtimestamp(now)),
                                'late': now - first['due'] > 120})

    def start(self):
        def loop():
            while True:
                try:
                    self.tick()
                except Exception as e:
                    print(f"Reminder Error: {e}")
                time.sleep(1)
        threading.Thread(target=loop, daemon=True).start()
