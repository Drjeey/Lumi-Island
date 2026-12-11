"""Google Calendar and Gmail reading, with made-up data: no network and no real account."""
import json
import unittest
from datetime import datetime, timezone
from unittest import mock

from lumi import google


def calendar(*events):
    return 'BEGIN:VCALENDAR\r\n' + ''.join('BEGIN:VEVENT\r\n' + '\r\n'.join(e) + '\r\nEND:VEVENT\r\n' for e in events) + 'END:VCALENDAR\r\n'


NOW = datetime(2026, 12, 10, 8, 0, tzinfo=timezone.utc)  # a Thursday


def at(meeting):
    return datetime.fromtimestamp(meeting['starts_at'], timezone.utc).strftime('%d %H:%M')


class CalendarTests(unittest.TestCase):
    def test_meet_link_and_window(self):
        text = calendar(
            ['UID:a', 'SUMMARY:Study group\\, week 3', 'DTSTART:20261211T100000Z', 'DTEND:20261211T110000Z',
             'X-GOOGLE-CONFERENCE:https://meet.google.com/abc-defg-hij'],
            ['UID:b', 'SUMMARY:Too late', 'DTSTART:20261225T100000Z', 'DTEND:20261225T110000Z'],
            ['UID:c', 'SUMMARY:All day', 'DTSTART;VALUE=DATE:20261212'],
            ['UID:d', 'SUMMARY:Over', 'DTSTART:20261210T060000Z', 'DTEND:20261210T070000Z'],
            ['UID:e', 'SUMMARY:Now on', 'DTSTART:20261210T073000Z', 'DTEND:20261210T090000Z',
             'DESCRIPTION:Join at https://evil.example/meet.google.com then https://meet.google.com/xyz'],
            ['UID:f', 'SUMMARY:Cancelled', 'STATUS:CANCELLED', 'DTSTART:20261211T100000Z'])
        found = google.upcoming(text, NOW)
        self.assertEqual([m['title'] for m in found], ['Now on', 'Study group, week 3'])
        self.assertEqual([m['join'] for m in found], ['https://meet.google.com/xyz', 'https://meet.google.com/abc-defg-hij'])

    def test_weekly_class_with_a_skipped_and_a_moved_week(self):
        text = calendar(
            ['UID:w', 'SUMMARY:Lecture', 'DTSTART;TZID=Africa/Nairobi:20260901T140000', 'DTEND;TZID=Africa/Nairobi:20260901T150000',
             'RRULE:FREQ=WEEKLY;BYDAY=TU,TH,FR', 'EXDATE;TZID=Africa/Nairobi:20261211T140000'],
            ['UID:w', 'SUMMARY:Lecture moved', 'RECURRENCE-ID;TZID=Africa/Nairobi:20261215T140000',
             'DTSTART;TZID=Africa/Nairobi:20261216T090000', 'DTEND;TZID=Africa/Nairobi:20261216T100000',
             'BEGIN:VALARM', 'DESCRIPTION:reminder', 'END:VALARM'])
        found = google.upcoming(text, NOW)
        self.assertEqual([(m['title'], at(m)) for m in found], [('Lecture', '10 11:00'), ('Lecture moved', '16 06:00')])

    def test_count_until_and_monthly(self):
        text = calendar(
            ['UID:c', 'SUMMARY:Ended by count', 'DTSTART:20261101T100000Z', 'RRULE:FREQ=DAILY;COUNT=3'],
            ['UID:u', 'SUMMARY:Ended by until', 'DTSTART:20261101T100000Z', 'RRULE:FREQ=DAILY;UNTIL=20261201T000000Z'],
            ['UID:m', 'SUMMARY:Second Friday', 'DTSTART:20260911T120000Z', 'RRULE:FREQ=MONTHLY;BYDAY=2FR'],
            ['UID:d', 'SUMMARY:Every third day', 'DTSTART:20261201T180000Z', 'RRULE:FREQ=DAILY;INTERVAL=3;COUNT=6'])
        found = google.upcoming(text, NOW)
        self.assertEqual([(m['title'], at(m)) for m in found],
                         [('Every third day', '10 18:00'), ('Second Friday', '11 12:00'), ('Every third day', '13 18:00'),
                          ('Every third day', '16 18:00')])

    def test_only_googles_private_calendar_address(self):
        good = 'https://calendar.google.com/calendar/ical/me%40gmail.com/private-123/basic.ics'
        self.assertEqual(google.check_address(f'  {good} '), good)
        for bad in ('http://calendar.google.com/calendar/ical/a/basic.ics', 'https://evil.example/calendar/ical/a/basic.ics',
                    'https://calendar.google.com.evil.example/calendar/ical/a/basic.ics',
                    'https://x@calendar.google.com/calendar/ical/a/basic.ics', 'file:///c:/secret.ics', ''):
            with self.assertRaises(ValueError, msg=bad):
                google.check_address(bad)


class FakeInbox:
    def __init__(self, *args, **kwargs):
        FakeInbox.made, FakeInbox.options = self, kwargs
        self.calls = []

    def login(self, *args): self.calls.append('login')
    def select(self, name, readonly=False): self.calls.append(('select', name, readonly))
    def search(self, *args): return 'OK', [b'1 2 3']
    def logout(self): self.calls.append('logout')

    def fetch(self, ident, what):
        self.calls.append(what)
        header = (b'From: =?utf-8?q?Dr_Ach=C3=A9?= <a@example.edu>\r\nSubject: Essay ' + ident + b'\r\n'
                  b'Date: Thu, 10 Dec 2026 08:00:00 +0000\r\n\r\n')
        return 'OK', [(b'x', header), b')']


class MailTests(unittest.TestCase):
    def test_reads_headers_without_marking_anything_read(self):
        account = json.dumps({'address': 'me@gmail.com', 'password': 'a' * 16})
        with mock.patch.object(google, '_read', return_value=account), mock.patch('imaplib.IMAP4_SSL', FakeInbox):
            result = google.unread(limit=2)
        self.assertEqual(result['count'], 3)
        self.assertEqual([(i['sender'], i['subject']) for i in result['items']], [('Dr Aché', 'Essay 3'), ('Dr Aché', 'Essay 2')])
        calls = FakeInbox.made.calls
        self.assertIn(('select', 'INBOX', True), calls)
        self.assertTrue(all('BODY.PEEK[HEADER' in c for c in calls if isinstance(c, str) and c.startswith('(')))
        self.assertEqual(calls[-1], 'logout')
        self.assertTrue(FakeInbox.options['ssl_context'].check_hostname)

    def test_a_normal_password_is_refused_before_anything_is_sent(self):
        with mock.patch('imaplib.IMAP4_SSL', side_effect=AssertionError('no connection expected')), \
                mock.patch.object(google, '_write', side_effect=AssertionError('nothing to save')):
            for address, password in (('me@gmail.com', 'MyPassw0rd!'), ('not an address', 'a' * 16)):
                with self.assertRaises(ValueError):
                    google.connect_mail(address, password)


if __name__ == '__main__':
    unittest.main()
