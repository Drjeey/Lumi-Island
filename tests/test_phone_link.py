"""The link to Lumi on a phone, over real encrypted connections to this PC."""
import hashlib
import json
import random
import socket
import ssl
import tempfile
import time
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest import mock
from urllib.parse import parse_qs, urlsplit

from lumi import focus, pads, phone_link

PEM = phone_link.make_certificate()


def free_port():
    """A port free for both TCP and UDP: Windows reserves some for only one of them."""
    for port in random.sample(range(20000, 45000), 50):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as tcp, socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as udp:
            try:
                tcp.bind(('0.0.0.0', port))
                udp.bind(('0.0.0.0', port))
            except OSError:
                continue
            return port
    raise RuntimeError('no free port')


class Config(dict):
    def save(self): self.saved = True


class Controller:
    def __init__(self):
        self.config, self.hops, self.requests = Config(), [], []
        self.phone = phone_link.PhoneLink(self, certificate=lambda: PEM, port=free_port())
        self.pads, self.app_window = pads.Pads(self), None
        self.media = SimpleNamespace(state={'active': False})
        self.permissions = SimpleNamespace(state=lambda: self.requests)
        self.focus = focus.FocusManager(self.push)

    def push(self, state, data=None): self.phone.noticed(state, data)
    def lumi_hopped(self, away): self.hops.append(away)


class Phone:
    """What the Android app does: trust only the certificate named in the QR code."""
    def __init__(self, port, print_=None):
        context = ssl.SSLContext(ssl.PROTOCOL_TLS_CLIENT)
        context.check_hostname, context.verify_mode = False, ssl.CERT_NONE
        self.sock = context.wrap_socket(socket.create_connection(('127.0.0.1', port), 5))
        self.sock.settimeout(4)
        found = phone_link._b64(hashlib.sha256(self.sock.getpeercert(True)).digest())
        if print_: assert found == print_
        self.lines = phone_link._lines(self.sock)

    def send(self, **message): self.sock.sendall((json.dumps(message) + '\n').encode())
    def read(self): return next(self.lines, None)
    def close(self): self.sock.close()

    def until(self, test):
        for _ in range(20):
            message = self.read()
            if message is None: raise AssertionError('closed')
            if message['t'] == 'state' and test(message): return message
        raise AssertionError('never came')


class Link(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        for patch in (mock.patch.object(focus, 'FOCUS_LOG_PATH', Path(folder.name) / 'log.json'),
                      mock.patch.object(phone_link, 'addresses', lambda: ['127.0.0.1'])):
            patch.start()
            self.addCleanup(patch.stop)
        self.ctrl = Controller()
        self.link = self.ctrl.phone
        self.addCleanup(self.link.stop)
        self.addCleanup(self.ctrl.focus.stop)

    def code(self):
        return {k: v[0] for k, v in parse_qs(urlsplit(self.link.begin_pairing()['url']).query).items()}

    def pair(self):
        code = self.code()
        phone = Phone(int(code['p']), code['f'])
        self.addCleanup(phone.close)
        phone.send(t='pair', secret=code['s'], name='Test phone')
        return phone, phone.read(), code

    def refused(self, **message):
        phone = Phone(self.link._port)
        phone.send(**message)
        answer = phone.read()
        phone.close()
        return answer == {'t': 'no'}

    def test_pairing_works_once_and_keeps_only_a_hash(self):
        phone, answer, code = self.pair()
        self.assertEqual(answer['t'], 'paired')
        self.assertNotIn(answer['key'], json.dumps(self.ctrl.config))
        self.assertEqual(self.link.state()['name'], 'Test phone')
        self.assertTrue(self.refused(t='pair', secret=code['s'], name='Second'))
        again = Phone(self.link._port)
        self.addCleanup(again.close)
        again.send(t='hello', id=answer['id'], key=answer['key'])
        self.assertEqual(again.read()['t'], 'welcome')

    def test_strangers_are_refused(self):
        code = self.code()
        self.assertTrue(self.refused(t='pair', secret='wrong', name='x'))
        self.assertTrue(self.refused(t='pair'))
        self.assertTrue(self.refused(t='hello', id='x', key='y'))
        self.assertTrue(self.refused(t='focus', do='start', minutes=5))
        self.assertIsNone(self.ctrl.focus.snapshot())
        self.link._secret = (code['s'], time.monotonic() - 1)  # the two minutes are up
        self.assertTrue(self.refused(t='pair', secret=code['s'], name='Late'))

    def test_one_timer_on_both(self):
        phone, _, _ = self.pair()
        phone.send(t='focus', do='start', minutes=25)
        state = phone.until(lambda s: s['focus'])
        self.assertEqual((state['focus']['total'], state['focus']['paused']), (1500, False))
        self.assertGreater(state['focus']['left'], 1495)
        self.ctrl.focus.toggle_pause()  # on the PC
        phone.until(lambda s: s['focus'] and s['focus']['paused'])
        phone.send(t='focus', do='resume')
        phone.until(lambda s: s['focus'] and not s['focus']['paused'])
        self.ctrl.focus.stop()
        self.assertEqual(phone.until(lambda s: not s['focus'])['done'], '')

    def test_a_finished_session_is_named_so_the_phone_can_keep_it(self):
        phone, _, _ = self.pair()
        phone.send(t='focus', do='start', minutes=1)
        ident = phone.until(lambda s: s['focus'])['focus']['id']
        self.ctrl.focus._end = time.monotonic() + 0.3
        self.assertEqual(phone.until(lambda s: s['done'])['done'], ident)

    def test_odd_requests_change_nothing(self):
        phone, _, _ = self.pair()
        for bad in ({'t': 'focus', 'do': 'start', 'minutes': 999}, {'t': 'focus', 'do': 'start', 'minutes': True},
                    {'t': 'focus', 'do': 'start', 'minutes': '5'}, {'t': 'lumi', 'at': 'moon'}, {'t': 'decide', 'id': 1}, {}):
            phone.send(**bad)
        phone.send(t='ping')
        while (answer := phone.read())['t'] != 'pong': pass
        self.assertIsNone(self.ctrl.focus.snapshot())
        self.assertEqual(self.ctrl.hops, [])
        phone.sock.sendall(b'x' * 6000)
        self.assertIsNone(phone.read())

    def test_music_and_a_waiting_agent_reach_the_phone_without_the_details(self):
        phone, _, _ = self.pair()
        self.ctrl.media.state = {'active': True, 'playing': True, 'title': 'A song'}
        self.ctrl.push('media', {})
        self.assertEqual(phone.until(lambda s: s['music'])['music'], 'A song')
        self.ctrl.requests = [{'id': 'the-secret-id', 'tool': 'Bash', 'input': 'del everything', 'cwd': 'C:/'}]
        self.ctrl.push('permission_requests', {})
        state = json.dumps(phone.until(lambda s: s['agent']))
        for private in ('the-secret-id', 'del everything', 'Bash'): self.assertNotIn(private, state)

    def test_lumi_hops_and_comes_home_when_the_phone_leaves(self):
        phone, _, _ = self.pair()
        phone.send(t='lumi', at='phone')
        phone.until(lambda s: s['lumi'] == 'phone')
        self.assertTrue(self.link.hop('pc'))
        phone.until(lambda s: s['lumi'] == 'pc')
        self.link.hop('phone')
        with mock.patch.object(phone_link, 'HOME_AFTER', 0.2):
            phone.close()
            time.sleep(1)
        self.assertEqual(self.ctrl.hops, [True, False, True, False])
        self.assertFalse(self.link.hop('phone'))  # nobody there

    def test_removing_the_phone_locks_it_out(self):
        phone, answer, _ = self.pair()
        port = self.link._port
        while not self.link.state()['connected']: time.sleep(0.01)
        self.link.forget()
        seen = []
        try:
            while (message := phone.read()) is not None: seen.append(message['t'])
        except OSError: pass
        self.assertIn('removed', seen)
        with self.assertRaises(OSError): Phone(port)
        self.link.begin_pairing()
        self.assertTrue(self.refused(t='hello', id=answer['id'], key=answer['key']))

    def test_the_phone_can_find_the_pc_again(self):
        _, answer, _ = self.pair()
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.settimeout(0.6)
            s.sendto(b'lumi? someone-else', ('127.0.0.1', self.link._port))
            with self.assertRaises(OSError): s.recvfrom(100)
            s.sendto(f'lumi? {answer["id"]}'.encode(), ('127.0.0.1', self.link._port))
            self.assertEqual(s.recvfrom(100)[0], f'lumi! {answer["id"]}'.encode())

    def test_talking_both_ways_at_once_keeps_the_connection(self):
        phone, _, _ = self.pair()
        for i in range(1500):  # reading while writing used to drop the phone now and then
            phone.send(t='ping')
            self.link._phone and self.link._phone.send({'t': 'news', 'n': i})
            while (answer := phone.read()) and answer['t'] != 'pong': pass
            self.assertIsNotNone(answer, f'dropped after {i} messages')

    def test_only_home_addresses(self):
        self.assertTrue(all(map(phone_link.at_home, ('192.168.1.5', '10.0.0.2', '172.16.4.1', '127.0.0.1'))))
        self.assertFalse(any(map(phone_link.at_home, ('8.8.8.8', '169.254.1.1', '0.0.0.0', 'x'))))


class OnTheIsland(unittest.TestCase):
    def test_a_hop_hides_lumi_without_changing_your_setting(self):
        from lumi import config, window
        sent = []
        c = mock.Mock(phone=SimpleNamespace(lumi_away=True), config={**config.DEFAULT_CONFIG, 'lumi_visible': True})
        c.prefs = lambda: {'lumi_visible': bool(c.config['lumi_visible']) and not c.phone.lumi_away}
        c.push = lambda state, data: sent.append((state, data))
        window.IslandController.lumi_hopped(c, True)
        time.sleep(0.8)
        c.phone.lumi_away = False
        window.IslandController.lumi_hopped(c, False)
        self.assertEqual(sent, [('hop', {'away': True}), ('prefs', {'lumi_visible': False}),
                                ('prefs', {'lumi_visible': True}), ('hop', {'away': False})])
        self.assertTrue(c.config['lumi_visible'])


if __name__ == '__main__':
    unittest.main()
