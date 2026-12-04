"""Builds the folder to upload to a static host (Netlify Drop, Cloudflare Pages...).
Run from design/prototype:  python tools/build_site.py [--with-music] [--url https://your-site]
Output: ../netlify-site  (index.html, js/, assets/ without the raw voice files, _headers).
Not included: Lumi.html, tools/, TOUR.md, assets/tour/raw/."""
import os, shutil, sys
root = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
out = os.path.abspath(os.path.join(root, '..', 'netlify-site'))
if os.path.isdir(out):
    shutil.rmtree(out)
os.makedirs(out)
import re
html = open(os.path.join(root, 'Lumi-Island.html'), encoding='utf-8').read()
html = re.sub(r'<link rel="stylesheet" href="_ds/[^"]*">' + chr(10) + '?', '', html)  # design-tool stylesheet that does not exist outside Claude Design
# link-preview picture needs an absolute address: python tools/build_site.py --url https://your-site.netlify.app
url = ''
for i, v in enumerate(sys.argv):
    if v == '--url' and i + 1 < len(sys.argv):
        url = sys.argv[i + 1].rstrip('/')
if url:
    html = html.replace('__SITE_URL__', url)
else:
    html = re.sub(r'<meta (property="og:image[^>]*|name="twitter:[^>]*)>' + chr(10) + '?', '', html)
    print('no --url given: link-preview picture left out of the build')
open(os.path.join(out, 'index.html'), 'w', encoding='utf-8').write(html)
shutil.copytree(os.path.join(root, 'js'), os.path.join(out, 'js'))
shutil.copytree(os.path.join(root, 'assets'), os.path.join(out, 'assets'), ignore=shutil.ignore_patterns('raw'))
# Songs are commercial recordings: they are NOT published unless you pass --with-music
if '--with-music' not in sys.argv:
    md = os.path.join(out, 'assets', 'music')
    for f in os.listdir(md):
        if f.lower().endswith(('.mp3', '.ogg', '.m4a', '.wav', '.webm')):
            os.remove(os.path.join(md, f))
    open(os.path.join(md, 'songs.json'), 'w').write('{"songs":[]}')
    print('music left out (use --with-music to include it)')
open(os.path.join(out, '_headers'), 'w').write("/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: no-referrer\n/js/*\n  Cache-Control: public, max-age=300\n/assets/*\n  Cache-Control: public, max-age=86400\n")
n = sum(len(f) for _, _, f in os.walk(out)); size = sum(os.path.getsize(os.path.join(d, f)) for d, _, fs in os.walk(out) for f in fs)
print('files', n, 'MB', round(size/1e6, 1), '->', out)
