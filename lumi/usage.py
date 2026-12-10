"""Read reported account limits; never infer allowance from token counts."""
import json
import math
import os
import sys
import time
from datetime import datetime
from pathlib import Path

from .config import DATA_DIR
from .permissions import read_utf8

CLAUDE_SNAPSHOT = DATA_DIR / 'claude-usage.json'


def windows(rate, provider, now=None):
    now = time.time() if now is None else now
    result = []
    if not isinstance(rate, dict):
        return result
    pairs = [('primary', 'Session'), ('secondary', 'Weekly')] if provider == 'codex' else [('five_hour', '5 hours'), ('seven_day', '7 days')]
    for key, label in pairs:
        item = rate.get(key)
        if not isinstance(item, dict):
            continue
        used = item.get('used_percent' if provider == 'codex' else 'used_percentage')
        reset = item.get('resets_at')
        if isinstance(used, bool) or not isinstance(used, (float, int)) or not math.isfinite(used) or not 0 <= used <= 100:
            continue
        if isinstance(reset, bool) or not isinstance(reset, (float, int)) or not math.isfinite(reset) or reset <= now:
            continue
        minutes = item.get('window_minutes')
        if provider == 'codex' and isinstance(minutes, (int, float)) and minutes > 0:
            label = (f'{minutes:g} min' if minutes < 60 else f'{minutes / 60:g} hours' if minutes < 2880
                     else f'{minutes / 1440:g} days')
        result.append({'label': label, 'remaining': round(100 - used, 1), 'resets_at': reset})
    return result


def codex_snapshot(root=None):
    root = Path(root or Path.home() / '.codex' / 'sessions')
    best = None
    # Read bounded tails only; do not load chat text or tokens into the returned data.
    try:
        files = sorted(root.rglob('*.jsonl'), key=lambda p: p.stat().st_mtime, reverse=True)[:20]
        for path in files:
            with path.open('rb') as stream:
                size = path.stat().st_size
                stream.seek(max(0, size - 512_000))
                lines = stream.read(512_000).splitlines()
                if size > 512_000:
                    lines = lines[1:]
            for line in reversed(lines):
                try:
                    event = json.loads(line)
                    payload = event.get('payload') or {}
                    if payload.get('type') != 'token_count' or not payload.get('rate_limits'):
                        continue
                    stamp = datetime.fromisoformat(event['timestamp'].replace('Z', '+00:00')).timestamp()
                    candidate = {'rate_limits': payload['rate_limits'], 'observed_at': stamp}
                    if best is None or stamp > best['observed_at']:
                        best = candidate
                    break
                except (ValueError, KeyError, TypeError, AttributeError):
                    continue
    except OSError:
        pass
    return best


def state(codex_root=None, claude_path=CLAUDE_SNAPSHOT, now=None):
    now = time.time() if now is None else now
    try:
        claude = json.loads(Path(claude_path).read_text(encoding='utf-8'))
    except (OSError, ValueError):
        claude = None
    answer = {}
    for provider, sample in [('codex', codex_snapshot(codex_root)), ('claude', claude)]:
        sample = sample if isinstance(sample, dict) else {}
        observed = sample.get('observed_at')
        valid_time = isinstance(observed, (int, float)) and math.isfinite(observed) and 0 < observed <= now + 60
        rows = windows(sample.get('rate_limits'), provider, now) if valid_time else []
        answer[provider] = {'windows': rows, 'observed_at': observed if valid_time else None,
                            'stale': bool(rows and now - observed > 300),
                            'low': any(row['remaining'] <= 10 for row in rows)}
    return answer


def collect_claude(stdin=None, stdout=None, path=CLAUDE_SNAPSHOT):
    """Status-line command: keep usage fields only and leave a readable terminal status."""
    try:
        stdout = stdout or sys.stdout or os.fdopen(1, 'w', encoding='utf-8', closefd=False)
        raw = read_utf8(stdin, 256_000)
        if len(raw) > 256_000:
            return
        payload = json.loads(raw)
        rate = payload.get('rate_limits', {})
        # Whitelist fields: never persist the prompt, model, project, or account details.
        clean = {}
        for key in ('five_hour', 'seven_day'):
            item = rate.get(key) if isinstance(rate, dict) else None
            if isinstance(item, dict):
                clean[key] = {field: item.get(field) for field in ('used_percentage', 'resets_at')}
        snapshot = {'rate_limits': clean, 'observed_at': time.time()}
        path = Path(path)
        temporary = path.with_name(path.name + f'.{os.getpid()}.tmp')
        try:
            temporary.write_text(json.dumps(snapshot), encoding='utf-8')
            os.replace(temporary, path)
        finally:
            temporary.unlink(missing_ok=True)
        rows = windows(clean, 'claude')
        stdout.write(' | '.join(f"{r['label']}: {r['remaining']:g}% left" for r in rows) or 'Usage unavailable')
        stdout.flush()
    except (OSError, ValueError, TypeError, AttributeError):
        return
