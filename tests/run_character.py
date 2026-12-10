"""Run the real app with disposable local preferences for visual QA.

python tests/run_character.py (dependencies may be installed in .runtime).
The command/result files are a local test driver, not a production API.
"""
import json
import os
import site
import sys
import threading
import time
from collections import deque
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
sys.argv[0] = str(ROOT / 'island7.py')  # pywebview resolves local URLs against the entry script
site.addsitedir(str(ROOT / '.runtime'))
site.addsitedir(str(ROOT / '.runtime' / 'win32'))
site.addsitedir(str(ROOT / '.runtime' / 'win32' / 'lib'))
os.add_dll_directory(str(ROOT / '.runtime' / 'pywin32_system32'))
from lumi import config

DATA = ROOT / '.runtime' / 'character-qa'
DATA.mkdir(parents=True, exist_ok=True)
for key, value in {'DATA_DIR': DATA, 'CONFIG_PATH': DATA / 'config.json', 'NOTES_PATH': DATA / 'notes.txt',
                   'REMINDERS_PATH': DATA / 'reminders.json', 'FOCUS_LOG_PATH': DATA / 'focus.json',
                   'STORAGE_PATH': DATA / 'storage'}.items():
    setattr(config, key, value)
from lumi.window import IslandController

controller = IslandController()
controller.config.update({'auto_start':False, 'lumi_idle':'always', 'motion':'full', 'onboarding_done':True,
                          'ai_setup_offered':True, 'sounds_offered':True, 'play_offered':True,
                          'last_greeting':time.strftime('%Y-%m-%d'), 'hide_in_fullscreen':False})
controller._apply_auto_start = lambda: None
controller._cleanup_old_storage = lambda: None
controller.hotkey.register = lambda value: None  # QA must not claim the installed app's global shortcut
controller.hotkey.unregister = lambda: None
paint_samples = deque(maxlen=2048)

def paint_profile(frame, event, arg):
    if frame.f_code.co_name == 'paint' and frame.f_code.co_filename.endswith(('lumi\\window.py', 'lumi/window.py')):
        if event == 'call':
            paint_profile.started = time.perf_counter()
        elif event == 'return' and hasattr(paint_profile, 'started'):
            paint_samples.append((time.perf_counter() - paint_profile.started) * 1000)

def performance_sample(seconds=3):
    import psutil
    group = [psutil.Process()] + psutil.Process().children(recursive=True)
    before = {}
    for process in group:
        try: before[process.pid] = sum(process.cpu_times()[:2])
        except psutil.Error: pass
    start = time.perf_counter()
    paint_samples.clear()
    time.sleep(seconds)
    elapsed = time.perf_counter() - start
    cpu, memory = 0, 0
    for process in group:
        try:
            if process.pid in before: cpu += max(0, sum(process.cpu_times()[:2]) - before[process.pid])
            memory += process.memory_info().rss
        except psutil.Error: pass
    samples = sorted(paint_samples)
    return {'cpu_one_core_percent': round(cpu / elapsed * 100, 2), 'rss_mib': round(memory / 1024**2, 1),
            'seconds': round(elapsed, 2), 'paint_count':len(samples), 'native_scale':controller._scale,
            'paint_p95_ms': round(samples[int((len(samples)-1)*.95)],2) if samples else None}

def driver():
    while True:
        command = DATA / 'command.json'
        if controller.window and command.exists():
            try:
                request = json.loads(command.read_text(encoding='utf-8'))
                command.unlink()
                if request.get('action') == 'performance':
                    result = performance_sample()
                elif request.get('action') == 'profile':
                    from System import Action
                    controller.window.native.Invoke(Action(lambda: sys.setprofile(paint_profile)))
                    result = True
                else:
                    window=controller.tools_window if request.get('window')=='tools' else controller.window
                    if not window:raise ValueError('Requested QA window is not open.')
                    result = window.evaluate_js(request['js'])
                (DATA / 'result.json').write_text(json.dumps({'id':request['id'], 'result':result}), encoding='utf-8')
            except Exception as error:
                (DATA / 'result.json').write_text(json.dumps({'error':str(error)}), encoding='utf-8')
        time.sleep(.2)

threading.Thread(target=driver, daemon=True).start()
controller.start()
