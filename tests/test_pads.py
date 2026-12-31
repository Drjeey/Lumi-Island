"""Phones as gamepads: friends' browsers over a real local connection, and your own phone over the encrypted link."""
import json
import time
import unittest
import urllib.error
import urllib.request
from pathlib import Path
from types import SimpleNamespace
from unittest import mock

from websockets.exceptions import ConnectionClosed
from websockets.sync.client import connect

from lumi import pads, phone_link
from tests.test_phone_link import Controller, Phone

ROOT = Path(__file__).resolve().parent.parent


def wait_for(test, seconds=4):
    until = time.monotonic() + seconds
    while time.monotonic() < until:
        if test(): return True
        time.sleep(0.01)
    return False


class Window:
    """Lumi's window: keeps what it was told to run."""
    def __init__(self): self.rows, self.runs = [], 0
    def run_js(self, script):
        self.runs += 1
        self.rows = json.loads(script[script.index('lumiPads(') + 9:-1])


class Friend:
    def __init__(self, port, **hello):
        self._opened = connect(f'ws://127.0.0.1:{port}/play', compression=None, open_timeout=4)
        self.ws = self._opened.__enter__()
        self.ws.send(json.dumps(hello))
    def hear(self): return json.loads(self.ws.recv(timeout=4))
    def press(self, **message): self.ws.send(json.dumps({'t': 'pad', **message}))
    def close(self): self.ws.close()


class Pads(unittest.TestCase):
    def setUp(self):
        self.ctrl = SimpleNamespace(app_window=Window(), played=[], play=lambda g: self.ctrl.played.append(g))
        self.pads = self.ctrl.pads = pads.Pads(self.ctrl, port=0)
        patch = mock.patch.object(phone_link, 'addresses', return_value=['192.168.1.20'])
        patch.start(); self.addCleanup(patch.stop); self.addCleanup(self.pads.stop)

    def invited(self):
        return self.pads.invite()['url'].split('#')[1]

    def rows(self): return self.ctrl.app_window.rows

    def test_a_tap_shorter_than_a_frame_still_reaches_the_game(self):
        seen, window = [], self.ctrl.app_window
        window.run_js = lambda script: seen.append((time.monotonic(), json.loads(script[script.index('lumiPads(') + 9:-1])[0][2]))
        player = self.pads.join('Zed', lambda m: None)
        for _ in range(3):
            seen.clear()
            self.pads.input(player, {'b': 1}); self.pads.input(player, {'b': 0})
            self.assertTrue(wait_for(lambda: len(seen) > 1 and seen[-1][1] == 0))
            down = next(t for t, b in seen if b == 1)
            self.assertGreater(seen[-1][0] - down, pads.PRESS * .6)

    def test_a_friend_joins_with_the_code_and_plays(self):
        code = self.invited()
        a = Friend(self.pads._port, code=code, name='  Zed\n<b>  long name here')
        hello = a.hear()
        self.assertEqual((hello['you'], hello['name'], hello['colour']), (0, 'Zed<b>  long n', pads.COLOURS[0]))
        a.press(b=5, x=100, y=-40, k=3)
        self.assertTrue(wait_for(lambda: self.rows() and self.rows()[0][2:] == [5, 100, -40, 0, 0, 3, True]))
        b = Friend(self.pads._port, code=code, name='')
        self.assertEqual(b.hear()['name'], 'Player 2')
        self.pads.opened('party')
        self.assertEqual(a.hear(), {'t': 'pad', 'game': 'party'})
        self.assertTrue(self.pads.tell(1, {'buzz': 40}))
        b.hear()
        self.assertEqual(b.hear(), {'buzz': 40, 't': 'pad'})
        a.close(); b.close()

    def test_without_the_code_nothing_happens(self):
        self.invited()
        for code in ('', 'wrong', None):
            f = Friend(self.pads._port, code=code, name='x')
            self.assertTrue(f.hear()['closed'])
        self.assertEqual(self.pads.state()['players'], [])

    def test_the_invitation_ends_but_players_stay_and_can_come_back(self):
        code = self.invited()
        a = Friend(self.pads._port, code=code, name='A'); hello = a.hear()
        self.pads.uninvite()
        self.assertTrue(Friend(self.pads._port, code=code).hear()['closed'])
        a.press(b=1); a.close()
        self.assertTrue(wait_for(lambda: not self.pads.state()['players'][0]['here']))
        self.assertTrue(wait_for(lambda: self.rows()[0][2] == 0), 'a held button must let go')
        again = Friend(self.pads._port, back=hello['back'])
        self.assertEqual(again.hear()['you'], 0)
        self.pads.remove(0)
        self.assertTrue(again.hear()['closed'])
        self.assertTrue(Friend(self.pads._port, back=hello['back']).hear()['closed'], 'removed means removed')

    def test_four_places_and_nonsense(self):
        code = self.invited()
        four = [Friend(self.pads._port, code=code, name=str(i)) for i in range(4)]
        self.assertEqual(sorted(f.hear()['you'] for f in four), [0, 1, 2, 3])
        self.assertTrue(Friend(self.pads._port, code=code).hear()['full'])
        four[0].press(b='x', x=9e9, y=None, u=[1], v=True, k=-5)
        four[1].press(b=2 ** 40, x=-9999)
        self.assertTrue(wait_for(lambda: any(r[2:4] == [0xFFFF, -100] for r in self.rows())))
        four[2].ws.send('[1,2')
        with self.assertRaises((ConnectionClosed, TimeoutError)): four[2].hear()
        four[3].ws.send('x' * 5000)
        with self.assertRaises((ConnectionClosed, TimeoutError)): four[3].hear()
        four[0].press(play='battle')  # only your own phone may open a game
        time.sleep(0.1)
        self.assertEqual(self.ctrl.played, [])

    def test_the_server_gives_out_one_page(self):
        self.invited()
        base = f'http://127.0.0.1:{self.pads._port}'
        with urllib.request.urlopen(base + '/', timeout=4) as answer:
            self.assertIn(b'Lumi gamepad', answer.read())
            self.assertIn("default-src 'none'", answer.headers['Content-Security-Policy'])
        for path in ('/config.json', '/../config.json', '/%2e%2e/config.json', '/index.html'):
            with self.assertRaises(urllib.error.HTTPError) as error: urllib.request.urlopen(base + path, timeout=4)
            self.assertEqual(error.exception.code, 404)
        self.pads.stop()
        self.assertTrue(wait_for(lambda: self._closed(base)))

    def _closed(self, base):
        try: urllib.request.urlopen(base, timeout=0.5).close(); return False
        except OSError: return True

    def test_the_newest_press_wins_and_none_queue_up(self):
        slow = self.ctrl.app_window
        run = slow.run_js
        slow.run_js = lambda s: (time.sleep(0.05), run(s))
        player = self.pads.join('A', lambda m: None)
        for i in range(300): self.pads.input(player, {'x': i % 100, 'b': 0})
        self.pads.input(player, {'x': 77, 'b': 1})
        self.assertTrue(wait_for(lambda: slow.rows and slow.rows[0][2:4] == [1, 77], 1))
        self.assertLess(slow.runs, 10)

    def test_closing_lumis_window_ends_it(self):
        code = self.invited()
        f = Friend(self.pads._port, code=code); f.hear()
        self.ctrl.app_window = None
        self.pads.closed()
        self.assertEqual(self.pads.state(), {'players': [], 'inviting': False, 'wanted': ''})


class YourOwnPhone(unittest.TestCase):
    def test_over_the_paired_link(self):
        ctrl = Controller()
        ctrl.app_window, played = Window(), []
        ctrl.play = played.append
        link = ctrl.phone
        with mock.patch.object(phone_link, 'addresses', return_value=['127.0.0.1']):
            from urllib.parse import parse_qs, urlsplit
            code = parse_qs(urlsplit(link.begin_pairing()['url']).query)
        self.addCleanup(link.stop)
        phone = Phone(int(code['p'][0]), code['f'][0])
        phone.send(t='pair', secret=code['s'][0], name='Pixel')
        self.assertEqual(next(phone.lines)['t'], 'paired')
        self.assertTrue(next(phone.lines)['play'])
        phone.send(t='pad', on=True, name='Me')
        hello = next(phone.lines)
        self.assertEqual((hello['t'], hello['you'], hello['name']), ('pad', 0, 'Me'))
        phone.send(t='pad', b=4, x=50)
        self.assertTrue(wait_for(lambda: ctrl.app_window.rows and ctrl.app_window.rows[0][2:4] == [4, 50]))
        phone.send(t='pad', play='battle'); phone.send(t='pad', play='../evil')
        self.assertTrue(wait_for(lambda: played == ['battle']))
        ctrl.pads.closed()
        self.assertEqual(len(ctrl.pads.state()['players']), 1, 'your phone waits for the next game')
        phone.sock.close()
        self.assertTrue(wait_for(lambda: ctrl.pads.state()['players'] == []))


class Page(unittest.TestCase):
    def test_the_party_is_offered_and_offline(self):
        self.assertIn('data-world="party"', (ROOT / 'ui' / 'app.html').read_text(encoding='utf-8'))
        for page in ('party', 'pad'):
            text = (ROOT / 'ui' / page / 'index.html').read_text(encoding='utf-8')
            self.assertNotIn('https://', text)
            self.assertNotIn('src="http', text)


if __name__ == '__main__':
    unittest.main()
