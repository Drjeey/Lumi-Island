import ctypes
import queue
import socket
import threading
import time
from ctypes import wintypes


class MEMORYSTATUSEX(ctypes.Structure):
    _fields_ = [("dwLength", wintypes.DWORD), ("dwMemoryLoad", wintypes.DWORD), ("ullTotalPhys", ctypes.c_uint64),
                ("ullAvailPhys", ctypes.c_uint64), ("ullTotalPageFile", ctypes.c_uint64), ("ullAvailPageFile", ctypes.c_uint64),
                ("ullTotalVirtual", ctypes.c_uint64), ("ullAvailVirtual", ctypes.c_uint64), ("ullAvailExtendedVirtual", ctypes.c_uint64)]


class MONITORINFO(ctypes.Structure):
    _fields_ = [("cbSize", wintypes.DWORD), ("rcMonitor", wintypes.RECT), ("rcWork", wintypes.RECT), ("dwFlags", wintypes.DWORD)]


class POWER(ctypes.Structure):
    _fields_ = [('AC', ctypes.c_ubyte), ('Flag', ctypes.c_ubyte), ('Percent', ctypes.c_ubyte), ('R1', ctypes.c_ubyte),
                ('L', ctypes.c_ulong), ('F', ctypes.c_ulong)]


# Reachable means any one of these answers: a single address can be blocked on a network that is otherwise fine
ONLINE_PROBES = (("1.1.1.1", 443), ("8.8.8.8", 53), ("www.microsoft.com", 443))


class SystemHelpers:
    _ram_history = []    # one sample every 10 s, last minute only
    _online = None       # None until the first check finishes

    @staticmethod
    def reachable(quick=False):
        """Whether the internet answers right now. quick: the two numeric addresses only, a second each (no name lookup)."""
        for address in ONLINE_PROBES[:2] if quick else ONLINE_PROBES:
            try:
                socket.create_connection(address, timeout=1 if quick else 2).close()
                return True
            except OSError:
                continue
        return False

    @staticmethod
    def read_memory_load():
        try:
            mem = MEMORYSTATUSEX()
            mem.dwLength = ctypes.sizeof(MEMORYSTATUSEX)
            ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(mem))
            return mem.dwMemoryLoad
        except Exception: return 0

    watched = threading.Event()  # set while the PC's figures are on screen

    @staticmethod
    def start_samplers():
        # High memory is normal on Windows; only flag it when it stays above 90% for a full minute.
        # Connectivity is a plain reachable/unreachable check, not a ping number.
        # It goes out to the network, so it runs every 10 s only while the figures are on screen, otherwise every 2 minutes.
        def sample():
            checked = -float('inf')
            while True:
                SystemHelpers._ram_history = (SystemHelpers._ram_history + [SystemHelpers.read_memory_load()])[-6:]
                if SystemHelpers.watched.is_set() or time.monotonic() - checked > 120:
                    SystemHelpers._online, checked = SystemHelpers.reachable(), time.monotonic()
                if SystemHelpers.watched.is_set(): time.sleep(10)
                else: SystemHelpers.watched.wait(10)
        threading.Thread(target=sample, daemon=True).start()

    @staticmethod
    def get_stats():
        ram = SystemHelpers.read_memory_load()
        history = SystemHelpers._ram_history
        ram_high = len(history) == 6 and min(history) >= 90 and ram >= 90
        try:
            p = POWER()
            ctypes.windll.kernel32.GetSystemPowerStatus(ctypes.byref(p))
            # Percent 255 = unknown, Flag 128 = no battery (desktop PC): report None so the UI shows "Plugged in"
            bat = None if p.Percent == 255 or p.Flag & 128 else p.Percent
            charging = p.AC == 1
        except Exception:
            bat, charging = None, False
        return {'ram': ram, 'ram_high': ram_high, 'bat': bat, 'charging': charging, 'online': SystemHelpers._online,
                'left': SystemHelpers.battery()[2]}

    @staticmethod
    def battery():
        """(percent or None, plugged in, minutes left or None when Windows doesn't know)."""
        p = POWER()
        if not ctypes.windll.kernel32.GetSystemPowerStatus(ctypes.byref(p)) or p.Percent == 255 or p.Flag & 128:
            return None, True, None
        left = None if p.AC == 1 or p.L == 0xFFFFFFFF else p.L // 60
        return p.Percent, p.AC == 1, left

    @staticmethod
    def send_key(vk):
        ctypes.windll.user32.keybd_event(vk, 0, 0, 0); ctypes.windll.user32.keybd_event(vk, 0, 2, 0)


class BatteryWatch:
    """Turns battery readings into the few moments worth showing: plugged in, unplugged, and running low."""
    LOW = (20, 10)

    def __init__(self):
        self._plugged = None
        self._warned = None  # the lowest warning already given on this discharge

    def update(self, level, plugged):
        """Returns 'plugged', 'unplugged', 'low' or None. The first reading only sets the scene, unless it's already low."""
        if level is None:
            return None
        before, self._plugged = self._plugged, plugged
        if plugged:
            self._warned = None
            return 'plugged' if before is False else None
        warn = next((at for at in reversed(self.LOW) if level <= at), None)
        if warn is not None and (self._warned is None or warn < self._warned):
            self._warned = warn
            return 'low'
        return 'unplugged' if before is True else None


class Volume:
    """System volume through Core Audio, falling back to the volume keys if that isn't available.

    Opening the audio device takes a few hundred milliseconds and COM objects belong to the thread that
    made them, so one worker thread keeps the device open and handles every change."""

    _requests = None

    @staticmethod
    def _worker():
        ctypes.windll.ole32.CoInitialize(None)
        endpoint = None
        while True:
            (action, value), reply = Volume._requests.get()
            steps = value if action == 'step' else 0
            try:
                if action == 'mic':
                    reply.put(Volume._microphone(value))
                    continue
                if endpoint is None:
                    from pycaw.pycaw import AudioUtilities
                    endpoint = AudioUtilities.GetSpeakers().EndpointVolume
                level = endpoint.GetMasterVolumeLevelScalar()
                if action == 'mute':
                    endpoint.SetMute(int(value), None)
                elif action == 'set' or steps:
                    level = min(1.0, max(0.0, value / 100 if action == 'set' else level + 0.02 * steps))
                    endpoint.SetMasterVolumeLevelScalar(level, None)
                    if (action == 'set' or steps > 0) and level > 0 and endpoint.GetMute():
                        endpoint.SetMute(0, None)
                reply.put({'level': round(level * 100), 'muted': bool(endpoint.GetMute())})
            except Exception as e:
                print(f"Volume Error: {e}")
                endpoint = None  # e.g. the default speakers changed; reopen next time
                if steps: SystemHelpers.send_key(0xAF if steps > 0 else 0xAE)
                reply.put(None)

    @staticmethod
    def _microphone(muted):
        """Windows' default microphone: mutes or unmutes it (None: only looks). Returns {'muted'}, or None without one."""
        from comtypes import CLSCTX_ALL
        from pycaw.pycaw import AudioUtilities, IAudioEndpointVolume
        device = AudioUtilities.GetMicrophone()
        if device is None:
            return None
        # QueryInterface, never ctypes.cast: a cast pointer shares one reference, which both then release (this crashed the app)
        control = device.Activate(IAudioEndpointVolume._iid_, CLSCTX_ALL, None).QueryInterface(IAudioEndpointVolume)
        if muted is not None:
            control.SetMute(int(muted), None)
        return {'muted': bool(control.GetMute())}

    @staticmethod
    def change(steps):
        """Moves the volume by 2% per step; returns the new level (0-100) and mute state, or None."""
        return Volume._ask('step', steps)

    @staticmethod
    def set_level(percent):
        return Volume._ask('set', max(0, min(100, int(percent))))

    @staticmethod
    def set_mute(muted):
        return Volume._ask('mute', bool(muted))

    @staticmethod
    def microphone(muted=None):
        return Volume._ask('mic', None if muted is None else bool(muted))

    @staticmethod
    def _ask(action, value):
        if Volume._requests is None:
            Volume._requests = queue.Queue()
            threading.Thread(target=Volume._worker, daemon=True).start()
        reply = queue.Queue()
        Volume._requests.put(((action, value), reply))
        try:
            return reply.get(timeout=2)
        except queue.Empty:
            return None

    @staticmethod
    def warm_up():
        # Opens the audio device in the background so the first scroll is instant
        Volume.change(0)


class Brightness:
    """The built-in screen's brightness, through Windows' WMI. Most external monitors don't offer this: None then."""
    _supported = None

    @staticmethod
    def _rows(name):
        import win32com.client
        return list(win32com.client.GetObject('winmgmts:\\\\.\\root\\WMI').InstancesOf(name))

    @staticmethod
    def _run(work):
        if Brightness._supported is False:
            return None
        import pythoncom
        pythoncom.CoInitialize()
        try:
            result = work()
            Brightness._supported = True
            return result
        except Exception:
            if Brightness._supported is None:
                Brightness._supported = False  # no such screen on this PC: don't ask again
            return None
        finally:
            pythoncom.CoUninitialize()

    @staticmethod
    def get():
        return Brightness._run(lambda: int(Brightness._rows('WmiMonitorBrightness')[0].CurrentBrightness))

    @staticmethod
    def set(percent):
        percent = max(5, min(100, int(percent)))  # never a black screen

        def work():
            for screen in Brightness._rows('WmiMonitorBrightnessMethods'):
                screen.WmiSetBrightness(0, percent)
            return percent
        return Brightness._run(work)


def battery_saver_on():
    status = POWER()
    ctypes.windll.kernel32.GetSystemPowerStatus(ctypes.byref(status))
    return status.R1 == 1  # SystemStatusFlag


def list_monitors():
    """Displays as physical-pixel rectangles, primary first."""
    user32 = ctypes.windll.user32
    monitors = []
    MONITORENUMPROC = ctypes.WINFUNCTYPE(ctypes.c_int, ctypes.c_void_p, ctypes.c_void_p, ctypes.POINTER(wintypes.RECT), ctypes.c_void_p)

    def callback(hmon, hdc, rect, data):
        info = MONITORINFO()
        info.cbSize = ctypes.sizeof(MONITORINFO)
        if user32.GetMonitorInfoW(ctypes.c_void_p(hmon), ctypes.byref(info)):
            m = info.rcMonitor
            monitors.append({'left': m.left, 'top': m.top, 'width': m.right - m.left, 'height': m.bottom - m.top,
                             'primary': bool(info.dwFlags & 1)})
        return 1

    user32.EnumDisplayMonitors(None, None, MONITORENUMPROC(callback), 0)
    monitors.sort(key=lambda m: (not m['primary'], m['left'], m['top']))
    return monitors
