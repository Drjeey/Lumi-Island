"""Build the Windows app folder; run Inno Setup separately to produce the installer.

Uses repo-local .runtime dependencies when present, and keeps PyInstaller caches here.
"""
import os
import site
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
os.chdir(ROOT)
sys.path.insert(0, str(ROOT))
runtime = ROOT / '.runtime'
if runtime.is_dir():
    # A local dependency set should not silently pull optional packages from the
    # developer's unrelated Python installations into the release artifact.
    sys.path[:] = [path for path in sys.path if 'site-packages' not in path.lower()]
    for directory in (runtime, runtime / 'win32', runtime / 'win32' / 'lib'):
        site.addsitedir(str(directory))
    dlls = runtime / 'pywin32_system32'
    if dlls.is_dir():
        os.add_dll_directory(str(dlls))

from lumi.config import VERSION

work = ROOT / 'build' / f'release-{VERSION}'
dist = ROOT / 'dist' / f'release-{VERSION}'
os.environ['PYINSTALLER_CONFIG_DIR'] = str(work / 'cache')
from PyInstaller.__main__ import run

run([str(ROOT / 'installer' / 'LumiIsland.spec'), '--noconfirm',
     '--distpath', str(dist), '--workpath', str(work)])
print(f'App folder: {dist / "LumiIsland"}')
