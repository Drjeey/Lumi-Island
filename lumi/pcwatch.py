"""What's happening on this PC that Lumi can react to: something arriving in Downloads, and a password box having
the keyboard. Off until you turn it on in Settings.

Only two things are ever read: the names and sizes of the files in your Downloads folder, and one yes/no from
Windows' accessibility service ("is the focused control a password box?"). Nothing is kept or sent anywhere, no
file is opened, and the page only hears "downloading", "downloaded" or "password"."""
import ctypes
import os
import threading
import time
import uuid
from pathlib import Path

# What browsers call a file that is still arriving
PARTIAL = ('.crdownload', '.part', '.partial', '.download', '.opdownload', '.tmp')
DOWNLOADS_ID = '{374DE290-123F-4565-9164-39C4925E467B}'
PICTURES_ID = '{33E28130-4E1E-4676-835A-98395C3BC3BB}'


def known_folder(folder_id, fallback):
    """Where Windows keeps one of your folders (it may have been moved, for example into OneDrive)."""
    try:
        guid = (ctypes.c_byte * 16).from_buffer_copy(uuid.UUID(folder_id).bytes_le)
        path = ctypes.c_wchar_p()
        if ctypes.windll.shell32.SHGetKnownFolderPath(ctypes.byref(guid), 0, None, ctypes.byref(path)) == 0:
            result = Path(path.value)
            ctypes.windll.ole32.CoTaskMemFree(path)
            return result
    except Exception as e:
        print(f"Known Folder Error: {e}")
    return Path.home() / fallback


class DownloadTracker:
    """Turns successive listings of a folder into "something is arriving" and "something arrived"."""

    def __init__(self):
        self._known = None   # names already dealt with
        self._sizes = {}     # new files being watched until they stop growing

    def update(self, files):
        """files: {name: size}. Returns (is something arriving now, how many files have just arrived)."""
        names = {n for n in files if not n.startswith(('.', '~')) and n.lower() != 'desktop.ini'}
        if self._known is None:
            self._known = names  # whatever was there already, half-finished downloads included, is old news
            return False, 0
        self._known &= names  # a file that went away and comes back is new again
        new = names - self._known
        arriving = {n for n in new if n.lower().endswith(PARTIAL)}
        arrived, sizes = 0, {}
        for name in new - arriving:
            growing_beside = any(name + ext in names for ext in PARTIAL)  # Firefox: an empty file next to name.part
            if not growing_beside and files[name] > 0 and self._sizes.get(name) == files[name]:
                self._known.add(name)
                arrived += 1
            else:
                sizes[name] = files[name]
        self._sizes = sizes
        return bool(arriving or sizes), arrived


def list_folder(folder):
    files = {}
    with os.scandir(folder) as entries:
        for entry in entries:
            try:
                if entry.is_file():
                    files[entry.name] = entry.stat().st_size
            except OSError:
                pass  # gone, or locked, between listing and looking
    return files


class PcWatcher:
    def __init__(self, config, push, folder=None):
        self._config, self._push = config, push
        self._folder = folder

    def start(self):
        for loop in (self._watch_downloads, self._watch_password):
            threading.Thread(target=loop, daemon=True).start()

    def _on(self):
        return bool(self._config.get('react_to_pc'))

    def _watch_downloads(self, interval=2.5):
        tracker, shown = DownloadTracker(), False
        folder = self._folder or known_folder(DOWNLOADS_ID, 'Downloads')
        while True:
            try:
                if self._on():
                    arriving, arrived = tracker.update(list_folder(folder))
                else:
                    tracker, arriving, arrived = DownloadTracker(), False, 0  # turned on again: start afresh
                if arriving != shown:
                    shown = arriving
                    self._push('pc', {'downloading': arriving})
                if arrived:
                    self._push('pc', {'downloaded': True})
            except Exception as e:
                print(f"Download Watch Error: {e}")
                time.sleep(30)
            time.sleep(interval)

    def _watch_password(self, interval=0.6):
        shown, automation, failures = False, None, 0
        while True:
            password = False
            if self._on():
                try:
                    if automation is None:
                        automation = _automation()
                    password = bool(automation.GetFocusedElement().CurrentIsPassword)
                    failures = 0
                except Exception as e:
                    # Common for a moment while windows open and close; only a persistent failure is worth reporting
                    failures += 1
                    if failures == 20:
                        print(f"Password Watch Error: {e}")
                    if automation is None:
                        time.sleep(30)
            if password != shown:
                shown = password
                self._push('pc', {'password': password})
            time.sleep(interval)


def _automation():
    """Windows' UI Automation, for this thread."""
    import comtypes
    import comtypes.client
    comtypes.CoInitialize()
    comtypes.client.GetModule('UIAutomationCore.dll')
    from comtypes.gen import UIAutomationClient as uia
    return comtypes.client.CreateObject(uia.CUIAutomation, interface=uia.IUIAutomation)
