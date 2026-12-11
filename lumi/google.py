"""Google Calendar and Gmail, read only, without signing Lumi into a Google account.

- Calendar: the calendar's private iCal address gives upcoming events and their Meet links.
- Gmail: an app password gives the sender and subject of unread mail. Personal accounts only.

Both secrets are kept in Windows Credential Manager. Nothing read here is saved or sent to an AI."""
import imaplib
import json
import re
import ssl
from datetime import date, datetime, timedelta, timezone
from email import message_from_bytes
from email.header import decode_header, make_header
from email.utils import parseaddr, parsedate_to_datetime
from urllib.parse import urlsplit
from urllib.request import Request, urlopen
from zoneinfo import ZoneInfo

from .credentials import SERVICE

CALENDAR, MAIL = 'google_calendar_url', 'gmail_account'
LIMIT = 10 * 1024 * 1024
MEETING_HOSTS = ('meet.google.com', 'zoom.us', 'teams.microsoft.com', 'teams.live.com')
DAYS = ('MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU')


# --- secrets -------------------------------------------------------------------------------------------------------
def _read(name):
    try:
        import keyring
        return keyring.get_password(SERVICE, name) or ''
    except Exception as error:
        print(f'Credential Manager Error: {error}')
        return ''


def _write(name, value):
    import keyring
    if value:
        keyring.set_password(SERVICE, name, value)
    else:
        try:
            keyring.delete_password(SERVICE, name)
        except keyring.errors.PasswordDeleteError:
            pass


def status():
    account = _read(MAIL)
    return {'calendar': bool(_read(CALENDAR)), 'mail': json.loads(account)['address'] if account else ''}


# --- calendar ------------------------------------------------------------------------------------------------------
def check_address(url):
    url = str(url or '').strip()
    parts = urlsplit(url)
    if (parts.scheme != 'https' or parts.netloc.lower() != 'calendar.google.com'
            or not parts.path.startswith('/calendar/ical/') or not parts.path.endswith('.ics')):
        raise ValueError('Paste the "Secret address in iCal format": it starts with https://calendar.google.com/calendar/ical/ and ends in .ics')
    return url


def _download(url):
    try:
        with urlopen(Request(url, headers={'User-Agent': 'LumiIsland'}), timeout=20) as response:
            if urlsplit(response.geturl()).hostname != 'calendar.google.com':
                raise ValueError('redirected')
            data = response.read(LIMIT + 1)
    except Exception:
        # Never repeat the error: it can contain the private address
        raise ValueError('Google Calendar did not answer. Check your connection, or copy the secret address again.') from None
    if len(data) > LIMIT:
        raise ValueError('That calendar is too large to read (over 10 MB).')
    text = data.decode('utf-8', errors='replace')
    if 'BEGIN:VCALENDAR' not in text:
        raise ValueError('That address did not return a calendar.')
    return text


def _events(text):
    """Each VEVENT as {NAME: [(parameters, value), ...]}."""
    event, depth = None, 0
    for line in re.sub(r'\r?\n[ \t]', '', text).splitlines():
        if line == 'BEGIN:VEVENT':
            event, depth = {}, 0
        elif event is None:
            continue
        elif line.startswith('BEGIN:'):
            depth += 1  # alarms inside an event have their own DESCRIPTION
        elif line.startswith('END:') and line != 'END:VEVENT':
            depth -= 1
        elif line == 'END:VEVENT':
            yield event
            event = None
        elif depth == 0:
            match = re.match(r'([A-Za-z0-9-]+)((?:;[^=;:]+=(?:"[^"]*"|[^;:]*))*):(.*)', line)
            if match:
                params = dict((k.upper(), v.strip('"')) for k, v in re.findall(r';([^=;:]+)=("[^"]*"|[^;:]*)', match[2]))
                event.setdefault(match[1].upper(), []).append((params, match[3]))


def _first(event, name):
    return event.get(name, [({}, '')])[0]


def _unescape(value):
    return re.sub(r'\\(.)', lambda m: '\n' if m[1] in 'nN' else m[1], value)


def _when(params, value):
    """A date for an all-day value, otherwise an aware datetime (a time without a zone is this PC's)."""
    if len(value) == 8:
        return datetime.strptime(value, '%Y%m%d').date()
    if value.endswith('Z'):
        return datetime.strptime(value, '%Y%m%dT%H%M%SZ').replace(tzinfo=timezone.utc)
    moment = datetime.strptime(value, '%Y%m%dT%H%M%S')
    try:
        return moment.replace(tzinfo=ZoneInfo(params['TZID']))
    except Exception:
        return moment.astimezone()


def _day_matches(day, start, rule, byday):
    """Whether a repeating event that began on `start` also falls on `day`."""
    frequency, interval = rule.get('FREQ'), int(rule.get('INTERVAL', 1))
    weekday = DAYS[day.weekday()]
    if frequency == 'DAILY':
        return (day - start).days % interval == 0 and (not byday or weekday in [d for _, d in byday])
    if frequency == 'WEEKLY':
        first = DAYS.index(rule.get('WKST', 'MO'))
        week = lambda d: d - timedelta(days=(d.weekday() - first) % 7)
        wanted = [d for _, d in byday] or [DAYS[start.weekday()]]
        return (week(day) - week(start)).days // 7 % interval == 0 and weekday in wanted
    months = (day.year - start.year) * 12 + day.month - start.month
    if frequency == 'MONTHLY':
        if months % interval:
            return False
    elif frequency == 'YEARLY':
        if (day.year - start.year) % interval or day.month != int(rule.get('BYMONTH', start.month)):
            return False
    else:
        return False
    length = ((day.replace(day=28) + timedelta(days=4)).replace(day=1) - timedelta(days=1)).day
    if byday:
        # "2TU" is the second Tuesday of the month, "-1FR" the last Friday
        return any(d == weekday and (not n or n == ((day.day - 1) // 7 + 1 if n > 0 else -((length - day.day) // 7 + 1)))
                   for n, d in byday)
    wanted = [int(v) for v in rule['BYMONTHDAY'].split(',')] if rule.get('BYMONTHDAY') else [start.day]
    return day.day in wanted or day.day - length - 1 in wanted


def _occurrences(start, value, earliest, latest):
    """Start times of a repeating event between two moments, in the event's own wall-clock time."""
    rule = dict(part.split('=', 1) for part in value.split(';') if '=' in part)
    byday = [(int(m[1] or 0), m[2]) for m in (re.fullmatch(r'([+-]?\d+)?(MO|TU|WE|TH|FR|SA|SU)', v)
             for v in rule.get('BYDAY', '').split(',')) if m]
    until = _when({}, rule['UNTIL']) if rule.get('UNTIL') else None
    if isinstance(until, date) and not isinstance(until, datetime):
        until = datetime.combine(until, datetime.max.time(), start.tzinfo)
    count = int(rule['COUNT']) if rule.get('COUNT') else None
    day = start.date()
    if count is None:  # no need to walk through the years before the window
        day = max(day, earliest.astimezone(start.tzinfo).date() - timedelta(days=1))
    seen = 0
    for _ in range(20000):
        moment = datetime.combine(day, start.timetz())
        if moment > latest or (until and moment > until) or (count is not None and seen >= count):
            return
        if _day_matches(day, start.date(), rule, byday):
            seen += 1
            if moment >= earliest:
                yield moment
        day += timedelta(days=1)


def join_link(event):
    text = ' '.join(_unescape(_first(event, name)[1]) for name in ('X-GOOGLE-CONFERENCE', 'LOCATION', 'DESCRIPTION'))
    for link in re.findall(r'https://[^\s<>"\'\)\\]+', text):
        host = (urlsplit(link).hostname or '').lower()
        if any(host == base or host.endswith('.' + base) for base in MEETING_HOSTS):
            return link.rstrip('.,;')
    return ''


def upcoming(text, now=None, days=7):
    """Timed events that have not ended, up to `days` ahead: [{title, starts_at, join}]."""
    now = now or datetime.now(timezone.utc)
    latest = now + timedelta(days=days)
    events = list(_events(text))
    # A repeat that was moved or cancelled arrives as its own event, naming the time it replaces
    replaced = set()
    for event in events:
        if 'RECURRENCE-ID' in event:
            moment = _when(*_first(event, 'RECURRENCE-ID'))
            if isinstance(moment, datetime):
                replaced.add((_first(event, 'UID')[1], moment.timestamp()))
    found = []
    for event in events:
        try:
            if _first(event, 'STATUS')[1] == 'CANCELLED':
                continue
            start = _when(*_first(event, 'DTSTART'))
            if not isinstance(start, datetime):
                continue  # all-day entries are not meetings
            end = _when(*_first(event, 'DTEND')) if 'DTEND' in event else start
            length = max(end - start, timedelta(minutes=1)) if isinstance(end, datetime) else timedelta(hours=1)
            earliest = now - length
            if 'RRULE' in event and 'RECURRENCE-ID' not in event:
                skipped = {_when(params, v).timestamp() for params, value in event.get('EXDATE', [])
                           for v in value.split(',') if len(v) > 8}
                uid = _first(event, 'UID')[1]
                starts = [m for m in _occurrences(start, _first(event, 'RRULE')[1], earliest, latest)
                          if m.timestamp() not in skipped and (uid, m.timestamp()) not in replaced]
            else:
                starts = [start] if earliest <= start <= latest else []
            for moment in starts:
                if moment + length > now:
                    found.append({'title': _unescape(_first(event, 'SUMMARY')[1])[:200] or '(no title)',
                                  'starts_at': moment.timestamp(), 'join': join_link(event)})
        except (ValueError, KeyError, OverflowError) as error:
            print(f'Calendar Event Error: {type(error).__name__}')
    return sorted(found, key=lambda m: m['starts_at'])[:30]


def connect_calendar(url):
    url = check_address(url)
    _download(url)  # only keep an address that works
    _write(CALENDAR, url)


def disconnect_calendar():
    _write(CALENDAR, '')


def meetings():
    return upcoming(_download(check_address(_read(CALENDAR))))


# --- mail ----------------------------------------------------------------------------------------------------------
def _inbox(address, password):
    # The default context checks Google's certificate; imaplib on its own would not
    box = None
    try:
        box = imaplib.IMAP4_SSL('imap.gmail.com', 993, ssl_context=ssl.create_default_context(), timeout=20)
        box.login(address, password)
        box.select('INBOX', readonly=True)  # nothing gets marked as read
        return box
    except imaplib.IMAP4.error:
        if box:
            box.shutdown()
        raise ValueError('Google refused the sign-in. Use an app password, not your normal one; school and work accounts cannot.') from None
    except OSError:
        raise ValueError('Could not reach Gmail. Check your connection.') from None


def connect_mail(address, password):
    address, password = str(address or '').strip(), re.sub(r'\s', '', str(password or ''))
    if not re.fullmatch(r'[^@\s"]+@[^@\s"]+\.[^@\s"]+', address) or not address.isascii():
        raise ValueError('Enter your Gmail address.')
    if not re.fullmatch(r'[a-z]{16}', password):
        raise ValueError('An app password is 16 letters. Your normal Google password will not work here.')
    _inbox(address, password).logout()
    _write(MAIL, json.dumps({'address': address, 'password': password}))


def disconnect_mail():
    _write(MAIL, '')


def _plain(value):
    try:
        return str(make_header(decode_header(value or '')))
    except Exception:
        return str(value or '')


def summarise(header):
    message = message_from_bytes(header)
    name, address = parseaddr(message.get('From', ''))
    try:
        when = parsedate_to_datetime(message.get('Date', '')).timestamp()
    except (TypeError, ValueError):
        when = 0
    return {'sender': (_plain(name) or address or 'Unknown sender')[:120],
            'subject': ' '.join(_plain(message.get('Subject', '')).split())[:200] or '(no subject)', 'when': when}


def unread(limit=10):
    account = _read(MAIL)
    if not account:
        raise ValueError('Connect Gmail first.')
    account = json.loads(account)
    box = _inbox(account['address'], account['password'])
    try:
        ids = box.search(None, 'UNSEEN')[1][0].split()
        items = []
        for ident in reversed(ids[-limit:]):
            parts = box.fetch(ident, '(BODY.PEEK[HEADER.FIELDS (FROM SUBJECT DATE)])')[1]
            if parts and isinstance(parts[0], tuple):
                items.append(summarise(parts[0][1]))
        return {'count': len(ids), 'items': items}
    except (imaplib.IMAP4.error, OSError):
        raise ValueError('Gmail stopped answering. Try again.') from None
    finally:
        try:
            box.logout()
        except Exception:
            pass
