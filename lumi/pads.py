"""Phones as gamepads for the games in Lumi's window, up to four at once.

Your own paired phone plays over the encrypted link (phone_link.py). Friends scan a QR code: their phone's browser
opens ui/pad/index.html from this PC, nothing is installed, and a friend's phone can press gamepad buttons and nothing
else. Their server runs only while Lumi's window is open and you have invited someone.

Buttons travel phone -> here -> the window (ui/app-pads.js), where the games see ordinary gamepads."""
import hmac
import json
import queue
import secrets
import socket
import threading
import time

from . import phone_link
from .config import BASE_DIR

PORT = 47654
MOST = 4                 # players
MAX_MESSAGE = 512
CONNECTIONS = 12
FASTEST = 1 / 75         # seconds between two updates to the window
PRESS = 0.05             # a press lasts at least this long, so a quick tap is never missed between two frames
GAMES = ('party', 'battle', 'aqua', 'dragons', 'winter', 'room')
COLOURS = ('#FF9F6E', '#5AA9FF', '#3FC78A', '#A97DFF')


def _whole(value, low, high):
    """A phone's number, kept inside its range; 0 for anything that isn't one."""
    if type(value) is not int: return 0
    return max(low, min(high, value))


def _name(value, spare):
    return ''.join(c for c in str(value or '')[:60] if c.isprintable()).strip()[:14] or spare


class _Player:
    def __init__(self, slot, name, send, owner):
        self.slot, self.name, self.send, self.owner = slot, name, send, owner
        self.back = secrets.token_urlsafe(16)  # lets a friend's phone take the same place again
        self.here = True
        self.rest()

    def rest(self):
        self.buttons = self.x = self.y = self.u = self.v = self.shakes = 0
        self._until = {}  # button: when its press may end

    def press(self, buttons):
        ends = time.monotonic() + PRESS
        for i in range(16):
            if (buttons & ~self.buttons) >> i & 1: self._until[i] = ends
        self.buttons = buttons

    def lingering(self):
        """Buttons already let go of whose press is still to be shown: {button: seconds left}."""
        now = time.monotonic()
        return {i: end - now for i, end in self._until.items() if end > now and not self.buttons >> i & 1}

    def row(self):
        return [self.slot, self.name, self.buttons | sum(1 << i for i in self.lingering()), self.x, self.y, self.u, self.v, self.shakes, self.here]


class _Guest:
    """A friend's browser. Sending waits in a thread of its own, so a slow phone holds nobody up."""
    def __init__(self, connection):
        self._connection = connection
        self._out = queue.Queue(maxsize=32)
        threading.Thread(target=self._run, daemon=True).start()

    def send(self, message):
        try: self._out.put_nowait(message)
        except queue.Full: pass  # only buzzes and health bars: a missed one is no loss

    def _run(self):
        while (message := self._out.get()) is not None:
            try: self._connection.send(json.dumps(message))
            except Exception: return

    def close(self):
        try: self._out.put_nowait(None)
        except queue.Full: pass


class Pads:
    def __init__(self, controller, port=PORT):
        self._ctrl = controller
        self._port = port
        self._lock = threading.RLock()
        self._players = {}         # slot -> _Player
        self._dirty = threading.Event()
        self._pump = 0             # which pump thread is the current one; 0 when none runs
        self._pumps = 0
        self._server = None
        self._code = ''            # what a new friend's phone must know; '' when nobody is invited
        self.place = ''            # what is open in Lumi's window
        self.wanted = ''           # a game a phone asked for while the window was still opening

    # --- players ---
    def join(self, name, send, owner=False):
        with self._lock:
            # Your own phone is player 1 whenever that place is free
            slot = next((s for s in range(MOST) if s not in self._players), None)
            if slot is None:  # a friend who left may be replaced
                slot = next((s for s, p in self._players.items() if not p.here), None)
            if slot is None: return None
            player = self._players[slot] = _Player(slot, _name(name, f'Player {slot + 1}'), send, owner)
        self._changed()
        return player

    def leave(self, player, keep=False):
        """keep: a friend's phone that only lost its connection finds its place again."""
        with self._lock:
            if self._players.get(player.slot) is not player: return
            player.here = False
            player.rest()
            if not keep: del self._players[player.slot]
        self._changed()

    def hello(self, player):
        return {'t': 'pad', 'you': player.slot, 'name': player.name, 'colour': COLOURS[player.slot], 'game': self.place, 'back': player.back}

    def input(self, player, message):
        with self._lock:
            if self._players.get(player.slot) is not player: return False
            player.press(_whole(message.get('b'), 0, 0xFFFF))
            for axis in 'xyuv': setattr(player, axis, _whole(message.get(axis), -100, 100))
            player.shakes = _whole(message.get('k'), 0, 10 ** 9)
        self._changed()
        return True

    def _changed(self):
        self._dirty.set()
        with self._lock:
            if self._pump or not self._ctrl.app_window: return
            self._pumps += 1
            self._pump = self._pumps
            threading.Thread(target=self._to_window, args=(self._pump, self._ctrl.app_window), daemon=True).start()

    def _to_window(self, mine, window):
        """Always the newest state and never a queue of old ones, so a busy window adds no delay later."""
        wait = None
        while True:
            self._dirty.wait(wait)
            self._dirty.clear()
            with self._lock:
                if self._pump != mine: return
                rows = [p.row() for p in self._players.values()]
                wait = min((left for p in self._players.values() for left in p.lingering().values()), default=None)
                if not rows: self._pump = 0  # the last word: nobody plays
            started = time.monotonic()
            try: window.run_js('window.lumiPads&&lumiPads(' + json.dumps(rows) + ')')
            except Exception as e:
                print(f'Gamepad Error: {e}')
                with self._lock:
                    if self._pump == mine: self._pump = 0
                return
            if not rows: return
            time.sleep(max(0, FASTEST - (time.monotonic() - started)))

    def tell(self, slot, message):
        """From a game: a buzz, or what the phone's own screen should show."""
        player = self._players.get(slot)
        if not player or not player.here or not isinstance(message, dict) or len(json.dumps(message)) > 700: return False
        player.send({**message, 't': 'pad'})
        return True

    def opened(self, place):
        """The window shows another game (or '' for the home page): every phone changes its buttons."""
        self.place = place if place in GAMES else ''
        for player in list(self._players.values()):
            if player.here: player.send({'t': 'pad', 'game': self.place})
        self._changed()

    def closed(self):
        """Lumi's window closed: the games are over."""
        with self._lock:
            self._pump, self.place, self.wanted = 0, '', ''
            guests = [p for p in self._players.values() if not p.owner]
            for p in guests: del self._players[p.slot]
        self._dirty.set()
        self.stop()
        self.opened('')

    # --- your own phone, over the paired link ---
    def from_phone(self, phone, message):
        player = getattr(phone, 'player', None)
        if message.get('off'):
            if player: self.leave(player)
            phone.player = None
        elif message.get('on'):
            if player: self.leave(player)
            phone.player = player = self.join(message.get('name'), phone.send, owner=True)
            phone.send(self.hello(player) if player else {'t': 'pad', 'full': True})
        elif message.get('play') in GAMES:
            self.wanted = message['play']
            self._ctrl.play(self.wanted)
        elif player: self.input(player, message)

    def phone_left(self, phone):
        player = getattr(phone, 'player', None)
        if player: self.leave(player)

    # --- friends' phones ---
    def invite(self):
        """An address for a QR code. It works until the invitation closes."""
        where = phone_link.addresses()
        if not where:
            return {'error': "This PC isn't on a network. Connect it to the same Wi-Fi as the phones."}
        with self._lock:
            if not self._server:
                try: self._start()
                except OSError as e:
                    print(f'Gamepad Server Error: {e}')
                    return {'error': 'Another copy of Lumi is already inviting phones. Close it and try again.'}
            self._code = self._code or secrets.token_urlsafe(9)
            # After the #, so the code is never sent as part of a page request
            return {'url': f'http://{where[0]}:{self._port}/#{self._code}'}

    def uninvite(self):
        """Nobody new can join. Whoever plays goes on playing."""
        with self._lock:
            self._code = ''
            playing = any(not p.owner for p in self._players.values())
        if not playing: self.stop()

    def _start(self):
        from websockets.sync.server import serve
        sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        try:
            sock.setsockopt(socket.SOL_SOCKET, getattr(socket, 'SO_EXCLUSIVEADDRUSE', socket.SO_REUSEADDR), 1)
            sock.bind(('0.0.0.0', self._port))
            sock.listen(CONNECTIONS)
        except OSError:
            sock.close()
            raise
        self._port = sock.getsockname()[1]
        self._seats = threading.BoundedSemaphore(CONNECTIONS)
        self._server = serve(self._guest, sock=sock, process_request=self._page, max_size=MAX_MESSAGE, max_queue=8,
                             compression=None, server_header=None, open_timeout=5, ping_interval=8, ping_timeout=12, close_timeout=1)
        threading.Thread(target=self._server.serve_forever, daemon=True).start()

    def stop(self):
        with self._lock:
            server, self._server, self._code = self._server, None, ''
        if server: threading.Thread(target=server.shutdown, daemon=True).start()

    def _page(self, connection, request):
        from websockets.datastructures import Headers
        from websockets.http11 import Response
        if not phone_link.at_home(connection.remote_address[0]) and connection.remote_address[0] != '127.0.0.1':
            return connection.respond(403, 'Only at home.\n')
        path = request.path.split('?')[0]
        if path == '/play' and request.headers.get('Upgrade', '').lower() == 'websocket': return None
        if path != '/': return connection.respond(404, 'Nothing here.\n')
        body = (BASE_DIR / 'ui' / 'pad' / 'index.html').read_bytes()
        return Response(200, 'OK', Headers({
            'Content-Type': 'text/html; charset=utf-8', 'Content-Length': str(len(body)), 'Connection': 'close', 'Cache-Control': 'no-store',
            'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer',
            'Content-Security-Policy': "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; "
                                       "connect-src 'self' ws:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"}), body)

    def _guest(self, connection):
        if not self._seats.acquire(blocking=False): return
        guest, player = _Guest(connection), None
        try:
            first = _read(connection.recv(timeout=8))
            player = self._welcome(first, guest)
            if not player: return
            guest.send(self.hello(player))
            for text in connection:
                if not self.input(player, _read(text)): break
        except Exception as e:  # gone, too slow or talking nonsense: each ends only this connection
            if type(e).__name__ not in ('ConnectionClosedError', 'ConnectionClosedOK', 'TimeoutError', 'ValueError', 'JSONDecodeError'):
                print(f'Gamepad Guest Error: {type(e).__name__}')
        finally:
            if player: self.leave(player, keep=True)
            guest.close()
            self._seats.release()

    def _welcome(self, first, guest):
        back, code = str(first.get('back') or ''), str(first.get('code') or '')
        with self._lock:
            for old in list(self._players.values()):
                if back and not old.owner and hmac.compare_digest(back.encode(), old.back.encode()):
                    again = _Player(old.slot, old.name, guest.send, False)
                    again.back = old.back
                    self._players[old.slot] = again
                    self._changed()
                    return again
            invited = bool(self._code) and hmac.compare_digest(code.encode(), self._code.encode())
        player = self.join(first.get('name'), guest.send) if invited else None
        if not player:
            guest.send({'t': 'pad', 'full': invited, 'closed': not invited})
            time.sleep(0.3)
        return player

    def remove(self, slot):
        with self._lock: player = self._players.get(slot)
        if player:
            player.send({'t': 'pad', 'closed': True})
            self.leave(player)

    def state(self):
        """For the players' panel in Lumi's window."""
        with self._lock:
            return {'players': [{'slot': p.slot, 'name': p.name, 'colour': COLOURS[p.slot], 'here': p.here, 'yours': p.owner}
                                for p in sorted(self._players.values(), key=lambda p: p.slot)],
                    'inviting': bool(self._code), 'wanted': self.wanted}


def _read(text):
    message = json.loads(text)
    if not isinstance(message, dict): raise ValueError('not an object')
    return message
