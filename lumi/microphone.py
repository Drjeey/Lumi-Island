"""Which microphone Lumi listens to, and why it can't when it can't."""
import winreg

CONSENT = r'Software\Microsoft\Windows\CurrentVersion\CapabilityAccessManager\ConsentStore\microphone'
BLOCKED = 'Windows is blocking the microphone. Turn on microphone access for desktop apps.'
MISSING = 'No microphone found. Plug one in, or choose another in Settings.'
BUSY = "The microphone didn't open. Another app may be using it."


def names():
    """The input devices to choose from, by name. Windows lists each one once per sound system; one list is enough."""
    import sounddevice as sd
    api = sd.query_hostapis(sd.default.hostapi)
    found = []
    for index in api['devices']:
        device = sd.query_devices(index)
        # The first entry of the default sound system is Windows' "whatever is the default" alias
        if device['max_input_channels'] > 0 and index != api['devices'][0] and device['name'] not in found:
            found.append(device['name'])
    return found


def device(config):
    """The chosen microphone's number, or None for Windows' default (also when the chosen one is unplugged)."""
    wanted = config.get('mic_device')
    if not wanted:
        return None
    import sounddevice as sd
    api = sd.query_hostapis(sd.default.hostapi)
    for index in api['devices']:
        info = sd.query_devices(index)
        if info['name'] == wanted and info['max_input_channels'] > 0:
            return index
    return None


def blocked():
    """True when Windows' privacy settings keep the microphone from desktop apps like this one."""
    for root, path in ((winreg.HKEY_LOCAL_MACHINE, CONSENT), (winreg.HKEY_CURRENT_USER, CONSENT),
                       (winreg.HKEY_CURRENT_USER, CONSENT + r'\NonPackaged')):
        try:
            with winreg.OpenKey(root, path) as key:
                if winreg.QueryValueEx(key, 'Value')[0] == 'Deny':
                    return True
        except OSError:
            pass
    return False


def problem():
    """What to tell someone whose microphone didn't open."""
    if blocked():
        return BLOCKED
    try:
        import sounddevice as sd
        if not any(d['max_input_channels'] > 0 for d in sd.query_devices()):
            return MISSING
    except Exception:
        return MISSING
    return BUSY
