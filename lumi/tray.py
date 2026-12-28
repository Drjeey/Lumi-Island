"""Lumi's icon by the clock: the way back when the island is hidden, and a few things worth one click."""
import threading


class Tray:
    """A WinForms NotifyIcon, made on the window's own thread (pywebview already runs WinForms)."""

    def __init__(self, icon_path, items, on_open):
        """items: (label, action) pairs, or None for a line. label may be a function, read each time the menu opens."""
        from System import EventHandler
        from System.ComponentModel import CancelEventHandler
        from System.Drawing import Icon, SystemIcons
        from System.Windows.Forms import ContextMenuStrip, MouseButtons, MouseEventHandler, NotifyIcon, ToolStripMenuItem, ToolStripSeparator
        self._handlers = []  # .NET keeps only weak ties to Python handlers
        self._menu = ContextMenuStrip()
        labelled = []
        for entry in items:
            if entry is None:
                self._menu.Items.Add(ToolStripSeparator())
                continue
            label, action = entry
            row = ToolStripMenuItem(label() if callable(label) else label)
            handler = EventHandler(lambda sender, args, act=action: _safely(act))
            row.Click += handler
            self._handlers.append(handler)
            self._menu.Items.Add(row)
            if callable(label):
                labelled.append((row, label))

        def opening(sender, args):
            for row, label in labelled:
                row.Text = label()

        self._opening = CancelEventHandler(opening)
        self._menu.Opening += self._opening
        self._icon = NotifyIcon()
        self._icon.Icon = Icon(str(icon_path)) if icon_path and icon_path.is_file() else SystemIcons.Application
        self._icon.Text = 'Lumi Island'
        self._icon.ContextMenuStrip = self._menu
        self._click = MouseEventHandler(lambda sender, args: _safely(on_open) if args.Button == MouseButtons.Left else None)
        self._icon.MouseClick += self._click
        self._icon.Visible = True

    def close(self):
        self._icon.Visible = False  # or it stays by the clock until the mouse passes over it
        self._icon.Dispose()


def _safely(action):
    # Never on the window's own thread: anything that talks to the page waits for that thread, and would wait for ever
    def run():
        try:
            action()
        except Exception as e:
            print(f"Tray Error: {e}")
    threading.Thread(target=run, daemon=True).start()
