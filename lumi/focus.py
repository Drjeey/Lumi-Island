import json
import os
import threading
import time
from datetime import date, datetime, timedelta

from .config import FOCUS_LOG_PATH

DURATIONS = (15, 25, 45, 60)


class FocusManager:
    """Focus sessions and breaks, with a small log of finished and stopped sessions."""

    def __init__(self, push):
        self._push = push
        self._lock = threading.Lock()
        self._session = 0          # bumped on every start/stop so a stale timer thread knows to stop
        self.kind = None           # 'focus' or 'break' while running
        self._started = None
        self._total = 0
        self.last_minutes = 25
        self._end = 0              # on the monotonic clock; moves later by however long you pause
        self._paused_at = None     # monotonic time the pause began

    @property
    def active(self):
        return self.kind is not None

    def start(self, minutes, kind='focus'):
        minutes = max(1, min(240, int(minutes)))
        with self._lock:
            self._log_stopped()
            self._session += 1
            session = self._session
            self.kind, self._started, self._total = kind, time.time(), minutes * 60
            self._end, self._paused_at = time.monotonic() + minutes * 60, None
            if kind == 'focus': self.last_minutes = minutes
        threading.Thread(target=self._loop, args=(session, kind, minutes * 60), daemon=True).start()

    @property
    def paused(self):
        return self.active and self._paused_at is not None

    def toggle_pause(self):
        with self._lock:
            if not self.active:
                return
            now = time.monotonic()
            if self._paused_at is None:
                self._paused_at = now
            else:  # time spent paused is neither counted down nor logged
                waited, self._paused_at = now - self._paused_at, None
                self._end += waited
                self._started += waited
        self._tick()

    @property
    def session(self):
        return self._session

    def snapshot(self):
        """The running timer for Lumi on the phone: which session, seconds left and in all. None when nothing runs."""
        with self._lock:
            if not self.active:
                return None
            return {'session': self._session, 'kind': self.kind, 'paused': self._paused_at is not None, 'total': self._total,
                    'left': max(0, round(self._end - (self._paused_at or time.monotonic()), 1))}

    def _tick(self):
        seconds = max(0, round(self._end - (self._paused_at or time.monotonic())))
        m, s = divmod(seconds, 60)
        self._push('focus_tick', {'timer': f'{m:02d}:{s:02d}', 'remaining': seconds, 'total': self._total,
                                  'kind': self.kind, 'paused': self._paused_at is not None})

    def stop(self):
        with self._lock:
            if not self.active:
                return
            self._log_stopped()
            self._session += 1
            kind, self.kind = self.kind, None
        self._push('focus_end', {'today': self.today(), 'stopped': True, 'kind': kind})

    def _log_stopped(self):
        # A focus session stopped early still counts the minutes actually spent
        if self.kind == 'focus' and self._started:
            paused_for = time.monotonic() - self._paused_at if self._paused_at is not None else 0
            done = int((time.time() - self._started - paused_for) // 60)
            if done >= 1:
                self._append(done, completed=False)

    def _loop(self, session, kind, total):
        # Ticks update the countdown without taking over whatever panel is open
        # Counted from the clock, not from the ticks: a slow page can delay a tick, but never the end
        while self._session == session:
            if self._paused_at is not None:
                time.sleep(0.1)
                continue
            seconds = round(self._end - time.monotonic())
            if seconds <= 0:
                break
            self._tick()
            time.sleep(min(1, max(0.05, self._end - time.monotonic() - (seconds - 1))))
        with self._lock:
            finished = self._session == session and self.kind == kind
            if finished:
                self.kind = None
                if kind == 'focus': self._append(total // 60, completed=True)
        if finished:
            data = {'finished': True, 'kind': kind, 'minutes': total // 60, 'today': self.today()}
            if kind == 'focus':
                data['milestone'] = self._milestone()
            self._push('focus_end', data)
            if kind == 'focus' and self.on_completed:
                self.on_completed(total // 60)

    # --- milestones ---
    def _milestone(self):
        """A short celebration line for 5 sessions in a day or each 7-day streak, each shown only once."""
        completed_today = sum(1 for e in self._read() if e.get('date') == date.today().isoformat() and e.get('completed'))
        streak = self.streak()
        candidates = []
        if completed_today == 5:
            candidates.append((f'five-{date.today().isoformat()}', 'Five focus sessions today. Impressive!'))
        if streak and streak % 7 == 0:
            candidates.append((f'streak-{streak}-{date.today().isoformat()}', f'{streak} days in a row of focus. Lovely streak!'))
        for key, text in candidates:
            if self.milestone_allowed is None or self.milestone_allowed(key):
                return text
        return None

    milestone_allowed = None  # set by the controller: records a milestone and says whether to show it
    on_completed = None  # set by the controller: a focus session was finished

    def streak(self):
        """Days in a row, ending today (or yesterday, if nothing yet today), with a finished focus session."""
        days = {e['date'] for e in self._read() if e.get('completed') and e.get('date')}
        day = date.today()
        if day.isoformat() not in days:
            day -= timedelta(days=1)
        count = 0
        while day.isoformat() in days:
            count += 1
            day -= timedelta(days=1)
        return count

    def week_summary(self, weeks_ago=1):
        """Totals for an ISO week (1 = last week, 0 = this week so far)."""
        target = (date.today() - timedelta(weeks=weeks_ago)).isocalendar()[:2]

        def week(entry):
            try: return date.fromisoformat(entry['date']).isocalendar()[:2]
            except (KeyError, TypeError, ValueError): return None  # an entry with no usable date

        entries = [e for e in self._read() if week(e) == target]
        return {'minutes': sum(e.get('minutes', 0) for e in entries),
                'sessions': sum(1 for e in entries if e.get('completed')),
                'days': len({e['date'] for e in entries}),
                'streak': self.streak(),
                'week': f'{target[0]}-W{target[1]:02d}'}

    # --- log ---
    def _read(self):
        try:
            data = json.loads(FOCUS_LOG_PATH.read_text(encoding='utf-8')) if FOCUS_LOG_PATH.exists() else []
            return [e for e in data if isinstance(e, dict)] if isinstance(data, list) else []
        except Exception as e:
            print(f"Focus Log Error: {e}")
            return []

    def _append(self, minutes, completed):
        entries = self._read()[-999:]  # keep the log small
        entries.append({'date': date.today().isoformat(), 'time': datetime.now().strftime('%H:%M'),
                        'minutes': minutes, 'completed': completed})
        try:  # written beside it and swapped in, so a power cut can't leave half a log
            tmp = FOCUS_LOG_PATH.with_name(FOCUS_LOG_PATH.name + '.tmp')
            tmp.write_text(json.dumps(entries, indent=1), encoding='utf-8')
            os.replace(tmp, FOCUS_LOG_PATH)
        except Exception as e: print(f"Focus Log Error: {e}")

    def totals(self):
        """Everything in the log: minutes focused and sessions finished."""
        entries = self._read()
        return {'minutes': sum(e.get('minutes', 0) for e in entries),
                'sessions': sum(1 for e in entries if e.get('completed'))}

    def today(self):
        today = date.today().isoformat()
        entries = [e for e in self._read() if e.get('date') == today]
        return {'minutes': sum(e.get('minutes', 0) for e in entries), 'sessions': sum(1 for e in entries if e.get('completed'))}

    def day(self):
        """Today's sessions for the dashboard's line of the day: when each ended ('HH:MM') and its minutes."""
        today = date.today().isoformat()
        return [{'end': e['time'], 'minutes': e.get('minutes', 0)} for e in self._read() if e.get('date') == today and e.get('time')]

    def week(self):
        """Minutes focused on each of the last seven days, oldest first; the last one is today."""
        minutes = {}
        for e in self._read():
            minutes[e.get('date')] = minutes.get(e.get('date'), 0) + e.get('minutes', 0)
        days = [date.today() - timedelta(days=n) for n in range(6, -1, -1)]
        return [{'date': d.isoformat(), 'minutes': minutes.get(d.isoformat(), 0)} for d in days]

    def state(self):
        return {'week': self.week(), 'streak': self.streak(), 'running': self.active, 'kind': self.kind, 'today': self.today(),
                'last_minutes': self.last_minutes, 'durations': DURATIONS, 'paused': self.paused}
