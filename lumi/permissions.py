"""Opt-in Claude Code permission prompts, carried over a private loopback connection."""
import json
import os
import secrets
import sys
import threading
import hashlib
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.request import Request, urlopen

from .config import BASE_DIR, DATA_DIR, FROZEN


ENDPOINT = DATA_DIR / 'claude-permission-endpoint.json'
MAX_INPUT = 256 * 1024
WAIT_SECONDS = 110
HOOK_TIMEOUT = 120


def hook_command():
    if FROZEN:
        return {'command': sys.executable, 'args': ['--claude-permission-hook']}
    return {'command': sys.executable, 'args': [str(BASE_DIR / 'island7.py'), '--claude-permission-hook']}


def planned_settings(current):
    """Return a new settings object, preserving every unrelated hook and setting."""
    if not isinstance(current, dict):
        raise ValueError('Claude Code settings must be a JSON object.')
    updated = json.loads(json.dumps(current))
    hooks = updated.setdefault('hooks', {})
    if not isinstance(hooks, dict):
        raise ValueError('Claude Code hooks must be a JSON object.')
    groups = hooks.setdefault('PermissionRequest', [])
    if not isinstance(groups, list):
        raise ValueError('PermissionRequest hooks must be a list.')
    handler = dict(type='command', **hook_command(), timeout=HOOK_TIMEOUT)
    marker = '--claude-permission-hook'
    kept = []
    for group in groups:
        if not isinstance(group, dict):
            kept.append(group)
            continue
        old = group.get('hooks')
        if not isinstance(old, list):
            kept.append(group)
            continue
        remaining = [h for h in old if not (isinstance(h, dict) and marker in (h.get('args') or []))]
        if len(remaining) == len(old):
            kept.append(group)
        elif remaining:
            group['hooks'] = remaining
            kept.append(group)
    groups[:] = kept
    groups.append({'hooks': [handler]})
    questions=hooks.setdefault('PreToolUse',[])
    if not isinstance(questions,list):raise ValueError('PreToolUse hooks must be a list.')
    kept=[]
    for group in questions:
        if not isinstance(group,dict) or not isinstance(group.get('hooks'),list):kept.append(group);continue
        remaining=[h for h in group['hooks'] if not (isinstance(h,dict) and marker in (h.get('args') or []))]
        if remaining or not group['hooks']:
            group['hooks']=remaining;kept.append(group)
    questions[:]=kept+[{'matcher':'AskUserQuestion','hooks':[dict(handler)]}]
    return updated


def removed_settings(current, command=None, status_line=False):
    """A copy of the settings without Lumi's entries; everything else stays. With command, only the entries that
    run that program go (an uninstall must not remove another copy's). status_line: the usage collector too."""
    if not isinstance(current, dict):
        raise ValueError('Claude Code settings must be a JSON object.')
    updated = json.loads(json.dumps(current))
    path_key = lambda value: str(value).replace('\\', '/').lower()

    def ours(handler):
        return (isinstance(handler, dict) and '--claude-permission-hook' in (handler.get('args') or [])
                and (command is None or path_key(handler.get('command')) == path_key(command)))

    hooks = updated.get('hooks')
    if isinstance(hooks, dict):
        emptied = False
        for event in ('PermissionRequest', 'PreToolUse'):
            groups = hooks.get(event)
            if not isinstance(groups, list):
                continue
            kept, found = [], False
            for group in groups:
                handlers = group.get('hooks') if isinstance(group, dict) else None
                if not isinstance(handlers, list) or not any(ours(h) for h in handlers):
                    kept.append(group)
                    continue
                found = True
                remaining = [h for h in handlers if not ours(h)]
                if remaining:
                    kept.append(dict(group, hooks=remaining))
            if found and not kept:
                del hooks[event]
                emptied = True
            else:
                hooks[event] = kept
        if emptied and not hooks:
            del updated['hooks']
    line = updated.get('statusLine')
    if status_line and isinstance(line, dict):
        text = path_key(line.get('command'))
        if '--claude-usage-statusline' in text and (command is None or path_key(command) in text):
            del updated['statusLine']
    return updated


def settings_preview(path=None, change=planned_settings):
    path = Path(path or Path.home() / '.claude' / 'settings.json')
    try:
        # The bytes as they are: read_text would turn CRLF into LF and the check before writing would never match
        raw = path.read_bytes().decode('utf-8') if path.exists() else '{}'
        current = json.loads(raw)
        updated = change(current)
    except (OSError, ValueError, TypeError) as e:
        return {'ok': False, 'error': f"Couldn't read Claude Code settings: {e}"}
    backup = path.with_name(path.name + '.lumi-backup')
    n = 1
    while backup.exists():
        backup = path.with_name(f'{path.name}.lumi-backup-{n}')
        n += 1
    return {'ok': True, 'path': str(path), 'backup': str(backup),
            'before': json.dumps(current, indent=2, ensure_ascii=False),
            'after': json.dumps(updated, indent=2, ensure_ascii=False),
            'changed': current != updated, 'fingerprint': hashlib.sha256(raw.encode('utf-8')).hexdigest()}


def install_hook(path=None, expected_fingerprint=None, change=planned_settings):
    """Called only after the Settings page shows the exact change and the user confirms."""
    path = Path(path or Path.home() / '.claude' / 'settings.json')
    preview = settings_preview(path, change)
    if not preview['ok'] or not preview['changed']:
        return preview
    if preview['fingerprint'] != expected_fingerprint:
        return {'ok': False, 'error': 'Claude Code settings changed since the preview. Review them again.'}
    backup = Path(preview['backup'])
    try:
        path.parent.mkdir(parents=True, exist_ok=True)
        raw = path.read_bytes() if path.exists() else b'{}'
        if hashlib.sha256(raw.decode('utf-8').encode('utf-8')).hexdigest() != expected_fingerprint:
            return {'ok': False, 'error': 'Claude Code settings changed since the preview. Review them again.'}
        if path.exists():
            # Keep every prior backup: an older one may be the only known good copy.
            backup.write_bytes(raw)
        tmp = path.with_name(path.name + '.lumi-tmp')
        tmp.write_text(preview['after'] + '\n', encoding='utf-8')
        os.replace(tmp, path)
    except (OSError, UnicodeError) as e:
        return {'ok': False, 'error': f"Couldn't update Claude Code settings: {e}"}
    preview['backup'] = str(backup) if backup.exists() else ''
    return preview


def removal_preview(path=None):
    return settings_preview(path, removed_settings)


def remove_hook(path=None, expected_fingerprint=None):
    """The same preview, check and backup as enabling."""
    return install_hook(path, expected_fingerprint, removed_settings)


def has_hook(path=None):
    preview = removal_preview(path)
    return bool(preview['ok'] and preview['changed'])


def remove_on_uninstall(path=None):
    """Run by the uninstaller: this copy's entries would otherwise point at a program that no longer exists."""
    change = lambda current: removed_settings(current, command=sys.executable, status_line=True)
    preview = settings_preview(path, change)
    if preview['ok'] and preview['changed']:
        install_hook(path, preview['fingerprint'], change)


def read_utf8(stream, limit):
    """What an agent piped in. It sends UTF-8, but Python before 3.15 reads a Windows pipe in the ANSI code page,
    which garbles accents and symbols, so the bytes are read and decoded here."""
    stream = stream if stream is not None else sys.stdin or os.fdopen(0, 'rb', closefd=False)
    raw = getattr(stream, 'buffer', stream).read(limit + 1)
    return raw.decode('utf-8') if isinstance(raw, bytes) else raw


def run_hook(endpoint=ENDPOINT, stdin=None, stdout=None):
    """No connection means no decision: Claude Code's own prompt stays in charge."""
    try:
        # The packaged Windows app uses the GUI subsystem: PyInstaller sets sys.std* to None,
        # although Claude Code still supplies pipe handles to the child process.
        stdout = stdout if stdout is not None else sys.stdout or os.fdopen(1, 'w', encoding='utf-8', closefd=False)
        raw = read_utf8(stdin, MAX_INPUT)
        if len(raw) > MAX_INPUT:
            return
        payload = json.loads(raw)
        if not isinstance(payload, dict) or not (payload.get('hook_event_name') == 'PermissionRequest' or
                (payload.get('hook_event_name')=='PreToolUse' and payload.get('tool_name')=='AskUserQuestion')):
            return
        info = json.loads(Path(endpoint).read_text(encoding='utf-8'))
        if not 1 <= int(info['port']) <= 65535 or not isinstance(info['token'], str):
            return
        body = json.dumps({'token': info['token'], 'request': payload}).encode('utf-8')
        req = Request(f"http://127.0.0.1:{info['port']}/permission", body,
                      {'Content-Type': 'application/json'}, method='POST')
        with urlopen(req, timeout=WAIT_SECONDS + 2) as response:
            decision = json.load(response).get('decision')
        if payload['hook_event_name']=='PreToolUse' and (decision=='deny' or isinstance(decision,dict)):
            details={'hookEventName':'PreToolUse','permissionDecision':'deny' if decision=='deny' else 'allow'}
            if isinstance(decision,dict):details['updatedInput']=dict(payload['tool_input'],answers=decision['answers'])
            stdout.write(json.dumps({'hookSpecificOutput':details})+'\n');stdout.flush()
        elif isinstance(decision,str) and decision in ('allow', 'deny'):
            result = {'hookSpecificOutput': {'hookEventName': 'PermissionRequest', 'decision': {'behavior': decision}}}
            if decision == 'deny':
                result['hookSpecificOutput']['decision']['message'] = 'Denied from Lumi Island.'
            stdout.write(json.dumps(result) + '\n')
            stdout.flush()
    except (OSError, ValueError, KeyError, TimeoutError):
        return
    except Exception:
        return  # A broken or closed Lumi must never take over Claude Code's decision.


class PermissionBridge:
    def __init__(self, controller, endpoint=ENDPOINT):
        self.controller = controller
        self.endpoint = Path(endpoint)
        self.token = secrets.token_urlsafe(32)
        self.lock = threading.RLock()
        self.pending = {}
        self.server = None

    def start(self):
        if not self.controller.config.get('claude_permissions') or self.server:
            return
        bridge = self

        class Handler(BaseHTTPRequestHandler):
            def log_message(self, *_):
                pass

            def do_POST(self):
                if self.path != '/permission' or int(self.headers.get('Content-Length', '0')) > MAX_INPUT + 1024:
                    self.send_error(400)
                    return
                try:
                    body = json.loads(self.rfile.read(int(self.headers.get('Content-Length', '0'))))
                    if not secrets.compare_digest(body.get('token', ''), bridge.token):
                        self.send_error(403)
                        return
                    result = bridge.ask(body.get('request'))
                    encoded = json.dumps({'decision': result}).encode('utf-8')
                    self.send_response(200)
                    self.send_header('Content-Type', 'application/json')
                    self.send_header('Content-Length', str(len(encoded)))
                    self.end_headers()
                    self.wfile.write(encoded)
                except (ValueError, TypeError, BrokenPipeError):
                    self.send_error(400)

        self.server = ThreadingHTTPServer(('127.0.0.1', 0), Handler)
        self.server.daemon_threads = True
        self.endpoint.write_text(json.dumps({'port': self.server.server_port, 'token': self.token}), encoding='utf-8')
        threading.Thread(target=self.server.serve_forever, daemon=True).start()

    def stop(self):
        with self.lock:
            for item in self.pending.values():
                item['event'].set()
            self.pending.clear()
        self._push()
        if self.server:
            self.server.shutdown()
            self.server.server_close()
            self.server = None
        try:
            self.endpoint.unlink(missing_ok=True)
        except OSError:
            pass

    def ask(self, request):
        if not self.controller.config.get('claude_permissions') or not isinstance(request, dict):
            return None
        question=request.get('hook_event_name')=='PreToolUse' and request.get('tool_name')=='AskUserQuestion'
        if (request.get('hook_event_name') != 'PermissionRequest' and not question) or not isinstance(request.get('tool_name'), str) or not isinstance(request.get('tool_input'), dict):
            return None
        questions=request['tool_input'].get('questions') if question else []
        if question and (not isinstance(questions,list) or not 1<=len(questions)<=4 or any(not isinstance(q,dict) or not isinstance(q.get('question'),str) or not isinstance(q.get('options'),list) for q in questions)):
            return None
        ident = secrets.token_urlsafe(16)
        item = {'id': ident, 'tool': request['tool_name'], 'input': json.dumps(request['tool_input'], indent=2, ensure_ascii=False),
                'cwd': str(request.get('cwd') or ''), 'event': threading.Event(), 'decision': None,
                'questions':questions or [],'session_id':str(request.get('session_id') or '')}
        with self.lock:
            self.pending[ident] = item
        self._push()
        item['event'].wait(WAIT_SECONDS)
        with self.lock:
            self.pending.pop(ident, None)
            decision = item['decision']
        self._push()
        return decision

    def decide(self, ident, decision):
        if decision not in ('allow', 'deny'):
            return False
        with self.lock:
            item = self.pending.get(str(ident))
            if not item or item['event'].is_set():
                return False
            if item['questions'] and decision=='allow':return False
            item['decision'] = decision
            item['event'].set()
        return True

    def answer(self,ident,answers):
        if not isinstance(answers,dict):return False
        with self.lock:
            item=self.pending.get(str(ident))
            if not item or item['event'].is_set() or not item['questions']:return False
            clean={}
            for question in item['questions']:
                value=answers.get(question['question'])
                labels=[o.get('label') for o in question['options'] if isinstance(o,dict)]
                if not isinstance(value,list) or not value or any(v not in labels for v in value):return False
                if not question.get('multiSelect') and len(value)!=1:return False
                clean[question['question']]=', '.join(value)
            item['decision']={'answers':clean};item['event'].set();return True

    def state(self):
        with self.lock:
            return [{k: v[k] for k in ('id', 'tool', 'input', 'cwd','questions','session_id')} for v in self.pending.values()]

    def _push(self):
        self.controller.push('permission_requests', {'requests': self.state()})
