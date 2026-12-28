"""Check the built app without opening UI, installing, or touching normal user data."""
import io
import json
import os
import site
import subprocess
import sys
import threading
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
site.addsitedir(str(ROOT / '.runtime'))
from PyInstaller.archive.readers import CArchiveReader
from lumi.config import VERSION
from lumi.permissions import PermissionBridge

folder = ROOT / 'dist' / f'release-{VERSION}' / 'LumiIsland'
exe = folder / 'LumiIsland.exe'
archive = CArchiveReader(str(exe)).open_embedded_archive('PYZ.pyz')
required = ['lumi.config', 'lumi.window', 'lumi.practical', 'lumi.practical_api',
            'lumi.desktop_tools', 'lumi.permissions', 'lumi.usage', 'pypdf', 'tzdata',
            'lumi.phone_link', 'segno', 'cryptography.x509']
for module in required:
    assert module in archive.toc, f'Missing bundled module: {module}'
assert VERSION in archive.extract('lumi.config').co_consts
for source in (ROOT / 'ui').rglob('*'):
    if source.is_file():
        bundled = folder / '_internal' / 'ui' / source.relative_to(ROOT / 'ui')
        assert bundled.read_bytes() == source.read_bytes(), f'UI mismatch: {source.name}'

profile = ROOT / 'build' / f'release-{VERSION}' / 'smoke-profile'
profile.mkdir(parents=True, exist_ok=True)
env = dict(os.environ, APPDATA=str(profile))
payload = {'hook_event_name': 'PermissionRequest', 'tool_name': 'Bash',
           'tool_input': {'command': 'echo packaged-hook-check'}, 'cwd': str(ROOT)}
# Closed Lumi: the frozen hook should exit successfully without a decision.
closed = subprocess.run([str(exe), '--claude-permission-hook'], input=json.dumps(payload),
                        capture_output=True, text=True, env=env, timeout=10)
assert closed.returncode == 0, closed.stderr
assert not closed.stdout.strip(), closed.stdout

class Controller:
    config = {'claude_permissions': True}
    def push(self, *_): pass

endpoint = profile / 'Lumi Island' / 'claude-permission-endpoint.json'
bridge = PermissionBridge(Controller(), endpoint)
bridge.start()
def decide():
    deadline = time.monotonic() + 8
    while time.monotonic() < deadline:
        pending = bridge.state()
        if pending:
            bridge.decide(pending[0]['id'], 'deny')
            return
        time.sleep(.05)

try:
    worker = threading.Thread(target=decide, daemon=True)
    worker.start()
    result = subprocess.run([str(exe), '--claude-permission-hook'], input=json.dumps(payload),
                            capture_output=True, text=True, env=env, timeout=10)
    assert result.returncode == 0, result.stderr
    assert json.loads(result.stdout)['hookSpecificOutput']['decision']['behavior'] == 'deny', result.stdout
finally:
    bridge.stop()

usage = {'rate_limits': {'five_hour': {'used_percentage': 25, 'resets_at': time.time() + 3600}}}
result = subprocess.run([str(exe), '--claude-usage-statusline'], input=json.dumps(usage),
                        capture_output=True, text=True, env=env, timeout=10)
assert result.returncode == 0, result.stderr
assert '75% left' in result.stdout, repr(result.stdout)
snapshot = json.loads((profile / 'Lumi Island' / 'claude-usage.json').read_text(encoding='utf-8'))
assert snapshot['rate_limits']['five_hour']['used_percentage'] == 25
# The uninstaller's cleanup, against a throwaway home folder: this copy's entry goes, other settings stay.
home = profile / 'home'
claude = home / '.claude' / 'settings.json'
claude.parent.mkdir(parents=True, exist_ok=True)
claude.write_text(json.dumps({'theme': 'dark', 'hooks': {'PermissionRequest': [{'hooks': [
    {'type': 'command', 'command': str(exe), 'args': ['--claude-permission-hook']}]}]}}), encoding='utf-8')
result = subprocess.run([str(exe), '--remove-claude-hook'], env=dict(env, USERPROFILE=str(home)), timeout=20)
assert result.returncode == 0
assert json.loads(claude.read_text(encoding='utf-8')) == {'theme': 'dark'}
print(f'Packaged {VERSION} verified: modules, UI, closed/live hook, usage collector and uninstall cleanup. User profile unchanged.')
