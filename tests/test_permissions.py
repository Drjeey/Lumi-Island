"""The hook protocol and opt-in settings write, without touching the user's profile."""
import io
import json
import subprocess
import sys
import tempfile
import threading
import time
import unittest
from pathlib import Path

from lumi.config import BASE_DIR
from lumi.permissions import (PermissionBridge, has_hook, install_hook, planned_settings, removal_preview, remove_hook,
                              remove_on_uninstall, removed_settings, run_hook, settings_preview)


REQUEST = {'hook_event_name': 'PermissionRequest', 'tool_name': 'Bash',
           'tool_input': {'command': 'echo hello'}, 'cwd': 'C:/work'}


class Controller:
    def __init__(self):
        self.config = {'claude_permissions': True}
        self.messages = []

    def push(self, name, data):
        self.messages.append((name, data))


class PermissionTests(unittest.TestCase):
    def test_question_answers_are_validated_and_return_original_questions(self):
        request={'hook_event_name':'PreToolUse','tool_name':'AskUserQuestion','tool_input':{'questions':[
            {'question':'Which framework?','options':[{'label':'React'},{'label':'Vue'}],'multiSelect':False}]}}
        with tempfile.TemporaryDirectory(dir=BASE_DIR) as folder:
            bridge=PermissionBridge(Controller(),Path(folder)/'endpoint.json');bridge.start()
            output=io.StringIO();worker=threading.Thread(target=run_hook,args=(bridge.endpoint,io.StringIO(json.dumps(request)),output));worker.start()
            try:
                deadline=time.monotonic()+3
                while not bridge.state() and time.monotonic()<deadline:time.sleep(.01)
                self.assertTrue(bridge.state());ident=bridge.state()[0]['id']
                self.assertFalse(bridge.decide(ident,'allow'))
                self.assertFalse(bridge.answer(ident,{'Which framework?':['Other']}))
                self.assertTrue(bridge.answer(ident,{'Which framework?':['React']}))
                worker.join(3);self.assertFalse(worker.is_alive())
                details=json.loads(output.getvalue())['hookSpecificOutput']
                self.assertEqual('allow',details['permissionDecision'])
                self.assertEqual(request['tool_input']['questions'],details['updatedInput']['questions'])
                self.assertEqual({'Which framework?':'React'},details['updatedInput']['answers'])
            finally:bridge.stop()

    def test_utf8_from_the_agent_survives_an_ansi_pipe(self):
        text = 'Caf\u00e9 \u2013 \u2713 \u00dd'
        request = dict(REQUEST, tool_input={'command': text})
        # What Python 3.13 and the packaged app give the hook: a text stream in the ANSI code page
        stdin = io.TextIOWrapper(io.BytesIO(json.dumps(request, ensure_ascii=False).encode('utf-8')), encoding='cp1252')
        with tempfile.TemporaryDirectory(dir=BASE_DIR) as folder:
            bridge = PermissionBridge(Controller(), Path(folder) / 'endpoint.json')
            bridge.start()
            worker = threading.Thread(target=run_hook, args=(bridge.endpoint, stdin, io.StringIO()))
            worker.start()
            try:
                deadline = time.monotonic() + 3
                while not bridge.state() and time.monotonic() < deadline:
                    time.sleep(.01)
                self.assertTrue(bridge.state())
                self.assertIn(text, bridge.state()[0]['input'])
                bridge.decide(bridge.state()[0]['id'], 'deny')
                worker.join(3)
            finally:
                bridge.stop()

    @unittest.skipUnless(sys.platform == 'win32', 'Windows GUI subprocess check')
    def test_windowed_python_can_write_hook_pipe(self):
        gui = Path(sys.executable).with_name('pythonw.exe')
        result = subprocess.run([str(gui), '-c',
                                 'import os; value=os.fdopen(0,"r",closefd=False).read(); os.fdopen(1,"w",closefd=False).write(value)'],
                                input='pipe-ok', capture_output=True, text=True, timeout=5)
        self.assertEqual(0, result.returncode)
        self.assertEqual('pipe-ok', result.stdout)

    def test_settings_preserved_backup_and_stale_preview(self):
        with tempfile.TemporaryDirectory(dir=BASE_DIR) as folder:
            path = Path(folder) / 'settings.json'
            original = {'theme': 'dark', 'hooks': {'PreToolUse': [{'hooks': [{'type': 'command', 'command': 'other'}]}]}}
            path.write_text(json.dumps(original), encoding='utf-8')
            preview = settings_preview(path)
            self.assertTrue(preview['ok'])
            self.assertEqual(original, json.loads(preview['before']))
            self.assertEqual('dark', json.loads(preview['after'])['theme'])
            self.assertFalse(install_hook(path, 'wrong')['ok'])
            self.assertEqual(original, json.loads(path.read_text(encoding='utf-8')))
            result = install_hook(path, preview['fingerprint'])
            self.assertTrue(result['ok'])
            self.assertEqual(original, json.loads(Path(result['backup']).read_text(encoding='utf-8')))
            installed = json.loads(path.read_text(encoding='utf-8'))
            self.assertEqual(original['hooks']['PreToolUse'], installed['hooks']['PreToolUse'][:-1])
            self.assertEqual('AskUserQuestion',installed['hooks']['PreToolUse'][-1]['matcher'])
            self.assertEqual(installed, planned_settings(installed))

    def test_removal_restores_other_settings_with_backup(self):
        original = {'theme': 'dark', 'hooks': {'PreToolUse': [{'hooks': [{'type': 'command', 'command': 'other'}]}]}}
        with tempfile.TemporaryDirectory(dir=BASE_DIR) as folder:
            path = Path(folder) / 'settings.json'
            path.write_bytes(json.dumps(original, indent=2).replace('\n', '\r\n').encode('utf-8'))  # edited on Windows
            self.assertTrue(install_hook(path, settings_preview(path)['fingerprint'])['ok'])
            self.assertTrue(has_hook(path))
            installed = path.read_bytes()
            self.assertFalse(remove_hook(path, 'wrong')['ok'])
            result = remove_hook(path, removal_preview(path)['fingerprint'])
            self.assertTrue(result['ok'])
            self.assertEqual(installed, Path(result['backup']).read_bytes())
            self.assertEqual(original, json.loads(path.read_text(encoding='utf-8')))
            self.assertFalse(has_hook(path))
        self.assertEqual({}, removed_settings(planned_settings({})))

    def test_uninstall_removes_only_this_copys_entries(self):
        with tempfile.TemporaryDirectory(dir=BASE_DIR) as folder:
            path = Path(folder) / 'settings.json'
            mine = planned_settings({'model': 'x'})
            mine['statusLine'] = {'type': 'command', 'command': sys.executable.replace('\\', '/') + ' --claude-usage-statusline'}
            path.write_text(json.dumps(mine), encoding='utf-8')
            remove_on_uninstall(path)
            self.assertEqual({'model': 'x'}, json.loads(path.read_text(encoding='utf-8')))
            other = {'hooks': {'PermissionRequest': [{'hooks': [
                {'type': 'command', 'command': 'C:/elsewhere/LumiIsland.exe', 'args': ['--claude-permission-hook']}]}]},
                'statusLine': {'type': 'command', 'command': 'my-status'}}
            path.write_text(json.dumps(other), encoding='utf-8')
            remove_on_uninstall(path)
            self.assertEqual(other, json.loads(path.read_text(encoding='utf-8')))
            remove_on_uninstall(Path(folder) / 'missing.json')
            self.assertFalse((Path(folder) / 'missing.json').exists())

    def test_allow_and_deny_over_hook_protocol(self):
        with tempfile.TemporaryDirectory(dir=BASE_DIR) as folder:
            ctrl = Controller()
            bridge = PermissionBridge(ctrl, Path(folder) / 'endpoint.json')
            bridge.start()
            try:
                for decision in ('allow', 'deny'):
                    output = io.StringIO()
                    worker = threading.Thread(target=run_hook, args=(bridge.endpoint, io.StringIO(json.dumps(REQUEST)), output))
                    worker.start()
                    deadline = time.monotonic() + 3
                    while not bridge.state() and time.monotonic() < deadline:
                        time.sleep(.01)
                    self.assertTrue(bridge.state())
                    item = bridge.state()[0]
                    self.assertEqual('Bash', item['tool'])
                    self.assertIn('echo hello', item['input'])
                    self.assertTrue(bridge.decide(item['id'], decision))
                    worker.join(3)
                    self.assertFalse(worker.is_alive())
                    result = json.loads(output.getvalue())['hookSpecificOutput']['decision']
                    self.assertEqual(decision, result['behavior'])
            finally:
                bridge.stop()

    def test_closed_disabled_and_shutdown_do_not_decide(self):
        with tempfile.TemporaryDirectory(dir=BASE_DIR) as folder:
            endpoint = Path(folder) / 'endpoint.json'
            output = io.StringIO()
            run_hook(endpoint, io.StringIO(json.dumps(REQUEST)), output)
            self.assertEqual('', output.getvalue())
            ctrl = Controller()
            bridge = PermissionBridge(ctrl, endpoint)
            bridge.start()
            ctrl.config['claude_permissions'] = False
            self.assertIsNone(bridge.ask(REQUEST))
            ctrl.config['claude_permissions'] = True
            worker = threading.Thread(target=bridge.ask, args=(REQUEST,))
            worker.start()
            deadline = time.monotonic() + 3
            while not bridge.state() and time.monotonic() < deadline:
                time.sleep(.01)
            self.assertTrue(bridge.state())
            bridge.stop()
            worker.join(3)
            self.assertFalse(worker.is_alive())
            self.assertFalse(endpoint.exists())
            self.assertFalse(bridge.state())


if __name__ == '__main__':
    unittest.main()
