"""Builds design/netlify-winter, the web copy of Winterlight Realms that a link opens. It is published on Cloudflare Pages (project winterlight-realms).

Only the game goes in it: the winter folder, and just those files elsewhere in ui/ that it imports.
Run again after changing the game: python design/make_winter_site.py"""
import json
import os
import re
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
UI = ROOT / 'ui'
OUT = ROOT / 'design' / 'netlify-winter'
SITE = 'https://winterlight-realms.pages.dev/'
PICTURE = ROOT / 'design' / 'winterlight-share.jpg'
JOLT = UI / 'battle' / 'vendor'
NAMED = re.compile(r"""(?:from\s*|import\s*\(\s*|import\s+|new URL\(\s*|src=|href=)["']([^"'#:]+\.(?:js|css|wasm|png|jpg|svg))["']""")


def game_files():
    """Everything the page reaches, followed from the page itself."""
    todo, seen = [UI / 'winter' / 'index.html'], []
    while todo:
        file = todo.pop().resolve()
        if file in seen:
            continue
        if not file.is_file() or UI.resolve() not in file.parents:
            raise SystemExit(f'Missing or outside the game: {file}')
        seen.append(file)
        if file.suffix in ('.html', '.js', '.css') and 'vendor' not in file.parts:
            todo += [file.parent / name for name in NAMED.findall(file.read_text(encoding='utf-8'))]
    seen += [p.resolve() for p in sorted(JOLT.glob('LICENSE*'))]
    return sorted(set(seen))


def early():
    """Asks for every script at once. Left alone, a browser finds them one import at a time, which is slow on a phone."""
    page = UI.resolve() / 'winter'
    return '\n'.join(f'<link rel="modulepreload" href="{Path(os.path.relpath(f, page)).as_posix()}">' for f in game_files() if f.suffix == '.js' and 'vendor' not in f.parts)


def share_tags():
    title, line = 'Winterlight Realms', 'Carry a fallen star home through nine winter places. A small Christmas adventure that plays in your browser.'
    tags = {'og:type': 'website', 'og:title': title, 'og:description': line, 'og:url': SITE, 'og:image': SITE + 'share.jpg', 'og:image:width': '1200', 'og:image:height': '630'}
    return '\n'.join([f'<meta property="{k}" content="{v}">' for k, v in tags.items()] + ['<meta name="twitter:card" content="summary_large_image">', '<link rel="icon" type="image/svg+xml" href="icon.svg">'])


def on_the_home_screen(out):
    """Icons and a manifest, so that the game added to a phone's home screen opens without the browser's bars."""
    for size in (180, 192, 512):
        shutil.copyfile(ROOT / 'design' / f'winterlight-icon-{size}.png', out / 'winter' / f'icon-{size}.png')
    icons = [{'src': f'icon-{s}.png', 'sizes': f'{s}x{s}', 'type': 'image/png'} for s in (192, 512)]
    about = {'name': 'Winterlight Realms', 'short_name': 'Winterlight', 'start_url': './', 'scope': './', 'display': 'fullscreen', 'background_color': '#10183A', 'theme_color': '#14302B', 'icons': icons}
    (out / 'winter' / 'app.webmanifest').write_text(json.dumps(about, indent=1), encoding='utf-8')
    return '\n'.join(['<link rel="manifest" href="app.webmanifest">', '<link rel="apple-touch-icon" href="icon-180.png">', '<meta name="mobile-web-app-capable" content="yes">', '<meta name="apple-mobile-web-app-capable" content="yes">',
                      '<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">', '<meta name="apple-mobile-web-app-title" content="Winterlight">'])


def build(out=OUT):
    if out.exists():
        shutil.rmtree(out)
    for file in game_files():
        target = out / file.relative_to(UI.resolve())
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(file, target)
    page = out / 'winter' / 'index.html'
    text = page.read_text(encoding='utf-8')
    assert '<!-- share -->' in text
    page.write_text(text.replace('<!-- share -->', share_tags() + '\n' + on_the_home_screen(out) + '\n' + early()).replace("connect-src 'none';", "connect-src 'none'; manifest-src 'self';"), encoding='utf-8', newline='\n')
    (out / 'winter' / 'icon.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><circle cx="24" cy="24" r="24" fill="#2F6B57"/><path d="M9 28c0-9 6-15 15-15s15 6 15 15-6 12-15 12S9 37 9 28z" fill="#FFD9C4"/><ellipse cx="18.5" cy="27" rx="2.3" ry="3.7"/><ellipse cx="29.5" cy="27" rx="2.3" ry="3.7"/><path d="M12 16c3-7 21-7 24 0z" fill="#B3322E"/><circle cx="24" cy="8" r="3.2" fill="#FFF8EC"/></svg>\n', encoding='utf-8')
    if PICTURE.is_file():
        shutil.copyfile(PICTURE, out / 'share.jpg')
    # a rewrite, not a redirect, would break the page's relative paths; browsers carry a gift's #words across a redirect
    (out / '_redirects').write_text('/ /winter/ 302\n', encoding='utf-8')
    (out / '_headers').write_text('/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: no-referrer\n  Cache-Control: no-cache\n', encoding='utf-8')
    return out


if __name__ == '__main__':
    out = build()
    files = [p for p in out.rglob('*') if p.is_file()]
    print(out, len(files), 'files', round(sum(p.stat().st_size for p in files) / 1e6, 2), 'MB')
