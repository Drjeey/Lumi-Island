"""Builds design/netlify-battle, the web copy of the Battle Realm that phones open. Upload that folder to Netlify.

Only the game goes in it. Run again after changing the game: python design/make_phone_site.py"""
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
UI = ROOT / 'ui'
OUT = ROOT / 'design' / 'netlify-battle'


def game_files():
    files = [UI / 'room' / 'js' / 'vendor' / 'three.min.js']
    files += [p for p in sorted((UI / 'battle').rglob('*')) if p.is_file() and (p.suffix in ('.html', '.js', '.css', '.wasm', '.efk', '.efkefc', '.efkmat', '.efkmodel', '.png', '.txt') and p.name != 'package.json' or p.name.startswith('LICENSE'))]
    return files


def build(out=OUT):
    if out.exists():
        shutil.rmtree(out)
    for file in game_files():
        target = out / file.relative_to(UI)
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(file, target)
    (out / '_redirects').write_text('/ /battle/index.html 302\n', encoding='utf-8')
    (out / '_headers').write_text('/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: no-referrer\n  Cache-Control: no-cache\n', encoding='utf-8')
    return out


if __name__ == '__main__':
    out = build()
    print(out, sum(p.is_file() for p in out.rglob('*')), 'files')
