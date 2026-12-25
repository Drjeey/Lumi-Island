"""Notifications, recent copies, the microphone, the eyes and command search. No window, sound device or clipboard is used."""
import re
import types
import unittest
from datetime import datetime
from pathlib import Path
from unittest import mock

from lumi import api, chat, clipboard, config, microphone, notifications, system, window
from lumi.live import LiveVoice

ROOT = Path(__file__).resolve().parent.parent


class Settings(dict):
    def save(self): pass


class Centre(unittest.TestCase):
    def setUp(self):
        self.now, self.focusing, self.pushed = datetime(2026, 12, 25, 12, 0).timestamp(), False, []
        self.config = Settings(quiet_in_focus=True)
        self.centre = notifications.NotificationCentre(self.config, lambda s, d: self.pushed.append((s, d)),
                                                       lambda: self.focusing, lambda: self.now)

    def shown(self, state='notice'): return [d for s, d in self.pushed if s == state]

    def test_shown_with_the_history_already_up_to_date(self):
        self.centre.post('Mail', 'Hello', 'there')
        self.assertEqual([s for s, _ in self.pushed], ['notices', 'notice'])
        self.assertEqual(self.pushed[0][1]['unread'], 1)

    def test_focus_holds_them_and_says_how_many_afterwards(self):
        self.focusing = True
        self.centre.tick()
        self.centre.post('Mail', 'One'); self.centre.post('Mail', 'Two')
        self.assertEqual(self.shown(), [])
        self.focusing = False
        self.centre.tick(); self.centre.tick()
        self.assertEqual(self.shown('notice_summary'), [{'count': 2}])

    def test_urgent_ones_come_through_quiet(self):
        self.centre.set_quiet(60)
        self.centre.post('Mail', 'Later')
        self.centre.post('Reminder', 'Now', urgent=True)
        self.assertEqual([n['title'] for n in self.shown()], ['Now'])

    def test_quiet_time_ends_by_itself(self):
        self.centre.set_quiet(60)
        self.assertEqual(self.centre.quiet_reason(), 'asked')
        self.now += 3601
        self.assertEqual(self.centre.quiet_reason(), '')

    def test_quiet_hours_pass_midnight(self):
        def at(h, m=0): return notifications.in_quiet_hours('22:00', '07:00', datetime(2026, 1, 1, h, m))
        self.assertEqual([at(21, 59), at(22), at(3), at(6, 59), at(7)], [False, True, True, True, False])
        self.assertTrue(notifications.in_quiet_hours('9:00', '17:00', datetime(2026, 1, 1, 12)))
        self.assertFalse(notifications.in_quiet_hours('nonsense', '07:00', datetime(2026, 1, 1, 3)))

    def test_snooze_comes_back_and_survives_clear(self):
        ident = self.centre.post('Mail', 'Hello')
        self.centre.snooze(ident, 10)
        self.centre.clear()
        self.now += 599; self.centre.tick()
        self.assertEqual(len(self.shown()), 1)
        self.now += 2; self.centre.tick()
        self.assertEqual(len(self.shown()), 2)

    def test_muted_apps_only_mutes_windows_ones(self):
        self.centre.post('Chatty', 'A', source='windows')
        self.centre.mute_app('Chatty')
        self.assertIsNone(self.centre.post('Chatty', 'B', source='windows'))
        self.assertIsNotNone(self.centre.post('Chatty', 'C'))
        self.centre.mute_app('Chatty', False)
        self.assertIsNotNone(self.centre.post('Chatty', 'D', source='windows'))

    def test_history_is_limited_and_never_leaks_the_app_id(self):
        for n in range(notifications.HISTORY + 5): self.centre.post('Mail', str(n), app_id='secret!App')
        items = self.centre.state()['items']
        self.assertEqual(len(items), notifications.HISTORY)
        self.assertNotIn('app_id', items[0])


class WindowsOnes(unittest.TestCase):
    def reader(self):
        notes = {1: ('Old', '', 'Before', ''), 2: ('Old', '', 'Before too', '')}
        reader = types.SimpleNamespace(notes=notes, reads=0, allowed=lambda: True)
        def read(known):
            reader.reads += 1
            return {i: None if i in known else n for i, n in notes.items()}
        reader.read = read
        return reader

    def test_only_new_ones_and_only_when_something_changed(self):
        reader, mark, centre = self.reader(), [0], mock.Mock()
        watcher = notifications.WindowsNotifications({'notify_windows': True}, centre, lambda: reader, lambda: mark[0])
        watcher.step(); watcher.step()
        centre.post.assert_not_called()      # what was there before you turned it on stays there
        self.assertEqual(reader.reads, 1)    # nothing changed: Windows isn't asked again
        reader.notes[3] = ('Mail', 'id', 'New', 'body'); mark[0] = 1
        watcher.step()
        centre.post.assert_called_once_with('Mail', 'New', 'body', app_id='id', source='windows')

    def test_refused_access_is_explained(self):
        centre, reader = mock.Mock(), self.reader()
        reader.allowed = lambda: False
        watcher = notifications.WindowsNotifications({'notify_windows': True}, centre, lambda: reader, lambda: 0)
        watcher._wake.set()
        watcher.step()
        self.assertEqual(centre.problem, notifications.DENIED)
        self.assertEqual(reader.reads, 0)


class Copies(unittest.TestCase):
    def setUp(self):
        self.config, self.number, self.text = {'clipboard_history': True}, 1, 'first'
        self.clips = clipboard.ClipboardHistory(self.config, lambda *a: None, lambda: self.text, lambda: self.number)
        self.clips.step()

    def copy(self, text): self.text = text; self.number += 1; self.clips.step()
    def kept(self): return [i['text'] for i in self.clips.state()['items']]

    def test_what_was_copied_before_is_not_read(self): self.assertEqual(self.kept(), [])

    def test_newest_first_without_repeats_or_private_ones(self):
        for text in ('a', 'b', None, '   ', 'x' * (clipboard.LONGEST + 1), 'a'): self.copy(text)
        self.assertEqual(self.kept(), ['a', 'b'])

    def test_limit_and_forgetting(self):
        for n in range(clipboard.LIMIT + 3): self.copy(str(n))
        self.assertEqual(len(self.kept()), clipboard.LIMIT)
        self.config['clipboard_history'] = False
        self.clips.refresh()
        self.assertEqual(self.kept(), [])

    def test_marks_password_managers_use_are_respected(self):
        class Error(Exception): pass
        def board(available, history=None):
            return types.SimpleNamespace(error=Error, CF_UNICODETEXT=13, RegisterClipboardFormat=lambda n: n, OpenClipboard=lambda: None,
                CloseClipboard=lambda: None, IsClipboardFormatAvailable=lambda f: f in available, GetClipboardData=lambda f: 'hello' if f == 13 else history)
        def read(*args):
            with mock.patch.dict('sys.modules', win32clipboard=board(*args)): return clipboard.read_text()
        self.assertEqual(read({13}), 'hello')
        self.assertIsNone(read({13, 'ExcludeClipboardContentFromMonitorProcessing'}))
        self.assertIsNone(read({13, 'CanIncludeInClipboardHistory'}, b'\0\0\0\0'))
        self.assertEqual(read({13, 'CanIncludeInClipboardHistory'}, b'\1\0\0\0'), 'hello')
        self.assertIsNone(read(set()))


class Mic(unittest.TestCase):
    def sound(self, devices):
        return types.SimpleNamespace(default=types.SimpleNamespace(hostapi=0), query_hostapis=lambda i: {'devices': list(range(len(devices)))},
                                     query_devices=lambda i=None: devices if i is None else devices[i])

    def test_chosen_one_or_the_default(self):
        devices = [{'name': 'Mapper', 'max_input_channels': 2}, {'name': 'Speakers', 'max_input_channels': 0}, {'name': 'Headset', 'max_input_channels': 1}]
        with mock.patch.dict('sys.modules', sounddevice=self.sound(devices)):
            self.assertEqual(microphone.names(), ['Headset'])
            self.assertEqual(microphone.device({'mic_device': 'Headset'}), 2)
            self.assertIsNone(microphone.device({'mic_device': 'Unplugged'}))
            self.assertIsNone(microphone.device({}))

    def test_the_reason_is_specific(self):
        with mock.patch.object(microphone, 'blocked', lambda: True): self.assertEqual(microphone.problem(), microphone.BLOCKED)
        with mock.patch.object(microphone, 'blocked', lambda: False):
            for devices, reason in (([], microphone.MISSING), ([{'name': 'M', 'max_input_channels': 1}], microphone.BUSY)):
                with mock.patch.dict('sys.modules', sounddevice=self.sound(devices)): self.assertEqual(microphone.problem(), reason)

    def test_windows_objects_are_never_cast(self):
        # A cast pointer shares one reference that both owners release: it crashed the app after a few openings of Controls
        for path in (ROOT / 'lumi').glob('*.py'):
            self.assertNotRegex(path.read_text(encoding='utf-8'), r'cast\(.*Activate|import .*\bcast\b', path.name)

    def test_muted_only_while_live_runs(self):
        live = LiveVoice.__new__(LiveVoice)
        live._mic, live.muted = mock.Mock(), False
        with mock.patch.object(LiveVoice, 'running', False): self.assertFalse(live.set_muted(True))
        with mock.patch.object(LiveVoice, 'running', True): self.assertTrue(live.set_muted(True))


class VoiceKey(unittest.TestCase):
    def press(self, held, busy=False):
        c = mock.Mock(HOLD_SECONDS=window.IslandController.HOLD_SECONDS, _voice_down=None)
        c.activity.current.return_value = busy
        with mock.patch.object(window.time, 'monotonic', side_effect=[10, 10 + held]):
            window.IslandController._voice_key_down(c)
            window.IslandController._voice_key_up(c)
        return c

    def test_hold_ends_the_recording_and_a_press_does_not(self):
        self.press(2)._chat.finish_recording.assert_called_once()
        self.press(.1)._chat.finish_recording.assert_not_called()

    def test_interrupts_when_lumi_is_busy(self):
        c = self.press(.1, busy=True)
        c.cancel_run.assert_called_once(); c.api.start_listening.assert_not_called()


class Search(unittest.TestCase):
    def find(self, text):
        first, _, rest = text.partition(' ')
        return [c[0] for c in api.matching_commands(first, rest)]

    def test_found_by_other_names_after_direct_matches(self):
        self.assertIn('focus', self.find('timer')); self.assertIn('clipboard', self.find('paste')); self.assertIn('alerts', self.find('notif'))
        self.assertEqual(self.find('mute')[0], 'mute')
        self.assertEqual(self.find('focus 45'), ['focus'])

    def test_typed_apps_come_before_loose_matches(self):
        ctrl = mock.Mock(); ctrl.config = Settings(config.DEFAULT_CONFIG); ctrl.focus.active = False
        ctrl.apps.search.return_value = [{'id': 'a', 'name': 'Timer Pro', 'icon': None}]
        island = api.IslandAPI(ctrl)
        self.assertEqual(island.search('timer')['results'][0]['title'], 'Timer Pro')
        self.assertEqual(island.search('volume 40')['results'][0]['arg'], 40)
        self.assertEqual(island.search('12*3')['results'][0]['arg'], '36')

    def test_dashboard_tools_are_checked(self):
        ctrl = mock.Mock(); ctrl.config = Settings()
        api.IslandAPI(ctrl).set_dash_tools(['note', 'note', 'rm -rf', 'mail', 'music', 'due', 'talk'])
        self.assertEqual(ctrl.config['dash_tools'], ['note', 'mail', 'music', 'due'])


class Page(unittest.TestCase):
    def test_eyes(self):
        self.assertEqual(window.eyes_toward(0, 0), (0.0, 0.0))
        self.assertEqual(window.eyes_toward(5000, 0), (3, 0))
        self.assertEqual(window.eyes_toward(0, -5000, 1.5), (0, -3))
        self.assertEqual(window.eyes_toward(900, 10), window.eyes_toward(1000, 12))  # nothing to redraw

    def test_the_page_and_python_agree(self):
        tools = (ROOT / 'ui/island-tools.js').read_text(encoding='utf-8')
        html = (ROOT / 'ui/island.html').read_text(encoding='utf-8')
        page = tools + (ROOT / 'ui/island.js').read_text(encoding='utf-8')
        rows = tools[tools.index('const TOOL_ROWS'):tools.index('const TOOLS')]
        self.assertEqual(set(re.findall(r"\['(\w+)', '[^']+', '\w+', ", rows)), set(api.DASH_TOOLS))
        self.assertTrue(set(config.DEFAULT_CONFIG['dash_tools']) <= set(api.DASH_TOOLS))
        for name in re.findall(r"\['\w+', '[^']+', '(\w+)', ", rows): self.assertIn(f'id="i-{name}"', html)
        for _, _, icon in api.COMMANDS:
            if icon != 'lumi': self.assertIn(f'id="i-{icon}"', html)
        for name in re.findall(r"openPage\('(\w+)'\)", rows): self.assertIn(name, api.TOOL_PAGES)
        for name in set(re.findall(r"\bcall\('(\w+)'", page)): self.assertTrue(hasattr(api.IslandAPI, name), name)
        for name in set(re.findall(r"\$\('([\w-]+)'\)", tools)): self.assertIn(f'id="{name}"', html)

    def test_new_settings_exist(self):
        for key in config.EDITABLE: self.assertIn(key, config.DEFAULT_CONFIG)
        for key in ('notify_windows', 'clipboard_history'): self.assertIs(config.DEFAULT_CONFIG[key], False)

    def test_guides_match(self):
        listed = re.findall(r"^        id: '(\w+)'", (ROOT / 'ui/lumi-guides.js').read_text(encoding='utf-8'), re.M)
        self.assertEqual(set(listed), api.GUIDE_IDS)


if __name__ == '__main__': unittest.main()
