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
        from lumi.window import IslandController
        IslandController().start()
