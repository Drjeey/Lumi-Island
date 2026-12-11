"""Copies Lumi's Nook from the world prototype into the app (ui/room/), so the room works with no internet.

Run after changing the prototype:  python design/make_room.py
The room page may not contact anything: its Content-Security-Policy forbids every connection. Multiplayer settings,
music recordings and tour videos are left out. ui/room/app-room.js is the app's own and is not overwritten."""
import re
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SOURCE, ROOM = ROOT / 'design' / 'prototype', ROOT / 'ui' / 'room'
LEFT_OUT = {'rooms-config.js'}  # the address of the online music room

POLICY = ("default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; "
          "img-src 'self' data: blob:; media-src data: blob:; font-src data:; connect-src 'none'; frame-src 'none'; "
          "form-action 'none'; base-uri 'none'")


def build():
    page = (SOURCE / 'Lumi-Island.html').read_text(encoding='utf-8')
    page = re.sub(r'<meta (?:property|name)="(?:og|twitter)[^>]*>\s*', '', page)
    page = re.sub(r'<link rel="stylesheet" href="_ds/[^>]*>\s*', '', page)
    page, cdn = re.subn(r'<script>window\.THREE\|\|document\.write\(.*?\)</script>\s*', '', page)
    assert cdn == 1, 'the online copy of three.js should be named exactly once'
    for name in LEFT_OUT:
        page = re.sub(r'<script src="js/%s[^"]*"></script>\s*' % re.escape(name), '', page)
    page = re.sub(r'(src="js/[^"?]+)\?v=\d+"', r'\1"', page)
    page = page.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="%s">' % POLICY, 1)
    page = page.replace('</body></html>', '<script src="app-room.js"></script>\n</body></html>', 1)
    assert 'app-room.js' in page

    shutil.rmtree(ROOM / 'js', ignore_errors=True)
    (ROOM / 'js' / 'vendor').mkdir(parents=True)
    for name in sorted(set(re.findall(r'<script src="js/([^"]+)"', page))):
        shutil.copyfile(SOURCE / 'js' / name, ROOM / 'js' / name)
    (ROOM / 'index.html').write_text(page, encoding='utf-8')
    files = [p for p in ROOM.rglob('*') if p.is_file()]
    print(f'ui/room: {len(files)} files, {sum(p.stat().st_size for p in files) // 1024} KB')


if __name__ == '__main__':
    build()
