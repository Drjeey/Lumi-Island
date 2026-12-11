"""Starts Lumi Island. The app itself lives in the lumi/ package and the interface in ui/."""
if __name__ == '__main__':
    import sys
    if '--claude-permission-hook' in sys.argv:
        from lumi.permissions import run_hook
        run_hook()
    elif '--remove-claude-hook' in sys.argv:
        from lumi.permissions import remove_on_uninstall
        remove_on_uninstall()
    elif '--claude-usage-statusline' in sys.argv:
        from lumi.usage import collect_claude
        collect_claude()
    else:
        # One Lumi at a time: a second launch (installer's Start box plus a shortcut, or Run at login) would draw a second island
        import ctypes
        _lock = ctypes.windll.kernel32.CreateMutexW(None, False, 'Local\\LumiIsland.SingleInstance' + ('' if getattr(sys, 'frozen', False) else '.Source'))
        if ctypes.windll.kernel32.GetLastError() == 183:  # ERROR_ALREADY_EXISTS
            sys.exit(0)
        from lumi.window import IslandController
        IslandController().start()
