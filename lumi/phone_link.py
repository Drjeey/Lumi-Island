"""The link to Lumi on your phone (mobile/android): one paired phone, over your own Wi-Fi, encrypted.

The PC has its own certificate. The pairing QR code carries that certificate's fingerprint and a one-time secret,
so the phone knows it is talking to this PC and the PC knows it is talking to the phone that saw the code.
After that the phone signs in with a key only it has; the PC keeps just that key's hash.

Both ends send one JSON object per line. The PC sends its whole state whenever it changes; the phone asks for things
(see _handle), and can be a gamepad for the games in Lumi's window (pads.py). Nothing here can run a command, read a
file or answer an agent."""
import base64
import hashlib
import hmac
import ipaddress
import json
import os
import queue
import secrets
import select
import socket
import ssl
import tempfile
import threading
import time
from datetime import date, datetime, timedelta, timezone
from urllib.parse import urlencode

from .credentials import SERVICE

PORT = 47653              # TCP for the link; UDP so the phone can find the PC again when its address changes
PAIR_SECONDS = 120        # how long a QR code works
QUIET_SECONDS = 30        # a phone that says nothing for this long is gone (it says hello every 10)
HOME_AFTER = 20           # Lumi comes back to the PC this long after the phone goes away
SEND_SECONDS = 8          # a phone that takes nothing for this long is gone
MAX_LINE = 4096
MAX_GUESTS = 8            # connections being served at once
ACCOUNT = 'phone_link_certificate'


def _b64(raw):
    return base64.urlsafe_b64encode(raw).decode().rstrip('=')


def _hash(text):
    return hashlib.sha256(text.encode()).hexdigest()


def make_certificate():
    """A new private key and a self-signed certificate for it, together as PEM text."""
    from cryptography import x509
    from cryptography.hazmat.primitives import hashes, serialization
    from cryptography.hazmat.primitives.asymmetric import ec
    key = ec.generate_private_key(ec.SECP256R1())
    name = x509.Name([x509.NameAttribute(x509.NameOID.COMMON_NAME, 'Lumi')])
    now = datetime.now(timezone.utc)
    cert = (x509.CertificateBuilder().subject_name(name).issuer_name(name).public_key(key.public_key())
            .serial_number(x509.random_serial_number()).not_valid_before(now - timedelta(days=1))
            .not_valid_after(now + timedelta(days=365 * 20)).sign(key, hashes.SHA256()))
    pem = serialization.Encoding.PEM
    return (key.private_bytes(pem, serialization.PrivateFormat.PKCS8, serialization.NoEncryption())
            + cert.public_bytes(pem)).decode()


def stored_certificate(new=False):
    """This PC's certificate, kept in Windows Credential Manager. new=True replaces it."""
    import keyring
    pem = '' if new else keyring.get_password(SERVICE, ACCOUNT) or ''
    if 'PRIVATE KEY' not in pem or 'BEGIN CERTIFICATE' not in pem:
        pem = make_certificate()
        keyring.set_password(SERVICE, ACCOUNT, pem)
    return pem


def _context(pem):
    context = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    context.minimum_version = ssl.TLSVersion.TLSv1_2
    handle, path = tempfile.mkstemp(prefix='lumi_', suffix='.pem')  # ssl only reads files; gone again at once
    try:
        with os.fdopen(handle, 'w') as file:
            file.write(pem)
        context.load_cert_chain(path)
    finally:
        os.unlink(path)
    return context


def fingerprint(pem):
    return _b64(hashlib.sha256(ssl.PEM_cert_to_DER_cert(pem[pem.index('-----BEGIN CERTIFICATE'):])).digest())


def addresses():
    """This PC's addresses at home, the one that leads to the router first."""
    found = []
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as probe:
            probe.connect(('192.0.2.1', 9))  # sends nothing: it only asks Windows which way out it would take
            found.append(probe.getsockname()[0])
    except OSError:
        pass
    try:
        found += [info[4][0] for info in socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET)]
    except OSError:
        pass
    return [a for a in dict.fromkeys(found) if at_home(a) and not ipaddress.ip_address(a).is_loopback][:4]


def at_home(address):
    try:
        ip = ipaddress.ip_address(address)
    except ValueError:
        return False
    return ip.is_private and not ip.is_link_local and not ip.is_unspecified


class _Phone:
    """One signed-in connection. Sending never waits for the network: a thread of its own does that.

    An encrypted socket can't be read and written at the same moment: the read then fails now and then, and the
    phone is dropped. So both take turns with _turn, and waiting for the phone to say something happens outside it."""

    def __init__(self, sock):
        self.sock = sock
        self._turn = threading.Lock()
        self._out = queue.Queue(maxsize=64)
        self.gone = False
        threading.Thread(target=self._send_all, daemon=True).start()

    def send(self, message):
        try:
            self._out.put_nowait(message)
        except queue.Full:
            self.close()

    def _send_all(self):
        while not self.gone:
            message = self._out.get()
            if message is None:
                return
            try:
                with self._turn:
                    self.sock.settimeout(SEND_SECONDS)
                    self.sock.sendall((json.dumps(message) + '\n').encode())
            except OSError:
                self.close()

    def recv(self, size):
        """What the phone sent, b'' once it is gone. Raises TimeoutError after QUIET_SECONDS of silence."""
        until = time.monotonic() + QUIET_SECONDS
        while not self.gone:
            with self._turn:
                self.sock.settimeout(0)
                try: return self.sock.recv(size)
                except (ssl.SSLWantReadError, ssl.SSLWantWriteError): pass  # nothing complete yet
            left = until - time.monotonic()
            if left <= 0: raise TimeoutError('the phone went quiet')
            select.select([self.sock], [], [], left)
        return b''

    def close(self):
        self.gone = True
        try: self._out.put_nowait(None)
        except queue.Full: pass
        # The plain socket's shutdown: SSLSocket's own would drop the encryption while the other thread may still send
        try: socket.socket.shutdown(self.sock, socket.SHUT_RDWR)
        except OSError: pass


class PhoneLink:
    def __init__(self, controller, certificate=stored_certificate, port=PORT):
        self._ctrl = controller
        self._certificate = certificate
        self._port = port
        self._lock = threading.RLock()
        self._server = self._finder = None
        self._pem = ''
        self._secret = None        # (the one-time secret, when it stops working on the monotonic clock)
        self._phone = None         # the connection in use
        self._guests = threading.BoundedSemaphore(MAX_GUESTS)
        self._run = secrets.token_hex(4)  # tells the phone when this is a new run of Lumi
        self._done = ''            # the last focus session that ran to its end
        self._sent = None
        self._home_timer = None
        self.lumi_away = False     # Lumi is on the phone
        self.error = ''

    # --- on and off ---
    def start(self):
        """Listens, if a phone is paired (or being paired). Returns a message when it can't."""
        with self._lock:
            if self._server:
                return None
            try:
                self._pem = self._certificate()
                context = _context(self._pem)
            except Exception as e:
                print(f'Phone Link Certificate Error: {e}')
                self.error = "Couldn't prepare the secure connection. Restart Lumi and try again."
                return self.error
            server = finder = None
            try:
                server = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
                server.setsockopt(socket.SOL_SOCKET, getattr(socket, 'SO_EXCLUSIVEADDRUSE', socket.SO_REUSEADDR), 1)
                server.bind(('0.0.0.0', self._port))
                server.listen(MAX_GUESTS)
                self._port = server.getsockname()[1]
                finder = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
                finder.bind(('0.0.0.0', self._port))
            except OSError as e:
                print(f'Phone Link Error: {e}')
                for s in (server, finder):
                    if s: s.close()
                self.error = 'Another copy of Lumi is already using the phone connection. Close it and try again.'
                return self.error
            self._server, self._finder, self.error = server, finder, ''
        threading.Thread(target=self._accept, args=(server, context), daemon=True).start()
        threading.Thread(target=self._answer_finders, args=(finder,), daemon=True).start()
        return None

    def start_if_paired(self):
        if self.paired(): self.start()

    def stop(self):
        with self._lock:
            server, finder, phone = self._server, self._finder, self._phone
            self._server = self._finder = self._phone = self._secret = None
            if self._home_timer: self._home_timer.cancel()
        for s in (server, finder):
            if s: s.close()
        if phone: phone.close()

    def paired(self):
        saved = self._ctrl.config.get('phone')
        return saved if isinstance(saved, dict) and saved.get('hash') and saved.get('id') else None

    # --- pairing ---
    def begin_pairing(self):
        """The address for a QR code that works once, for two minutes."""
        problem = self.start()
        if problem:
            return {'error': problem}
        where = addresses()
        if not where:
            return {'error': "This PC isn't on a network. Connect it to the same Wi-Fi as your phone."}
        with self._lock:
            secret = secrets.token_urlsafe(24)
            self._secret = (secret, time.monotonic() + PAIR_SECONDS)
        return {'url': 'lumi://pair?' + urlencode({'h': ','.join(where), 'p': self._port, 'f': fingerprint(self._pem),
                                                   's': secret, 'n': pc_name()}), 'seconds': PAIR_SECONDS}

    def cancel_pairing(self):
        with self._lock:
            self._secret = None
        if not self.paired(): self.stop()

    def _pair(self, message):
        with self._lock:
            secret, until = self._secret or ('', 0)
            given = message.get('secret')
            if not secret or time.monotonic() > until or not isinstance(given, str) \
                    or not hmac.compare_digest(given.encode(), secret.encode()):
                return None
            self._secret = None
            key, ident = secrets.token_urlsafe(32), secrets.token_urlsafe(9)
            name = ''.join(c for c in str(message.get('name') or '') if c.isprintable()).strip()[:40] or 'Your phone'
            self._ctrl.config['phone'] = {'id': ident, 'name': name, 'hash': _hash(key), 'since': date.today().isoformat()}
            self._ctrl.config.save()
        return {'t': 'paired', 'id': ident, 'key': key, 'pc': pc_name()}

    def _known(self, message):
        saved = self.paired()
        return bool(saved and isinstance(message.get('id'), str) and isinstance(message.get('key'), str)
                    and hmac.compare_digest(message['id'].encode(), saved['id'].encode())
                    and hmac.compare_digest(_hash(message['key']), saved['hash']))

    def forget(self):
        """Removes the phone. It has to scan a new code to come back."""
        self._ctrl.config['phone'] = {}
        self._ctrl.config.save()
        with self._lock:
            phone = self._phone
        if phone: phone.send({'t': 'removed'}); time.sleep(0.2)
        self.stop()
        self._lumi_to('pc')

    # --- connections ---
    def _accept(self, server, context):
        while True:
            try:
                sock, (address, _) = server.accept()
            except OSError:
                if self._server is not server: return  # closed by stop()
                time.sleep(0.2)
                continue
            if not at_home(address) or not self._guests.acquire(blocking=False):
                sock.close()
                continue
            threading.Thread(target=self._serve, args=(sock, context), daemon=True).start()

    def _serve(self, sock, context):
        phone = None
        try:
            sock.settimeout(8)
            sock.setsockopt(socket.IPPROTO_TCP, socket.TCP_NODELAY, 1)  # a gamepad can't wait for a full packet
            sock = context.wrap_socket(sock, server_side=True)
            lines = _lines(sock, time.monotonic() + 8)
            first = next(lines, None) or {}
            if first.get('t') == 'pair':
                answer = self._pair(first)
            else:
                answer = {'t': 'welcome', 'pc': pc_name()} if first.get('t') == 'hello' and self._known(first) else None
            if not answer:
                sock.sendall(b'{"t": "no"}\n')
                return
            sock.sendall((json.dumps(answer) + '\n').encode())
            phone = _Phone(sock)
            self._joined(phone)
            for message in _lines(phone):
                if phone.gone: break
                self._handle(phone, message)
        except (OSError, ValueError):
            pass
        finally:
            if phone: phone.close(); self._left(phone)
            try: sock.close()
            except OSError: pass
            self._guests.release()

    def _joined(self, phone):
        with self._lock:
            if not self._server or not self.paired():  # removed, or Lumi is closing, while it was joining
                phone.send({'t': 'removed'})
                raise ValueError('no longer paired')
            before, self._phone, self._sent = self._phone, phone, None
            if self._home_timer: self._home_timer.cancel(); self._home_timer = None
        if before: before.close()
        self.update()

    def _left(self, phone):
        self._ctrl.pads.phone_left(phone)
        with self._lock:
            if self._phone is not phone:
                return  # another connection took over
            self._phone = None
            if self.lumi_away:
                self._home_timer = threading.Timer(HOME_AFTER, self._come_home)
                self._home_timer.daemon = True
                self._home_timer.start()

    def _come_home(self):
        if not self._phone: self._lumi_to('pc')

    def _answer_finders(self, finder):
        """The PC's address can change. A phone that is paired asks the whole network for it, by id."""
        while True:
            try:
                data, where = finder.recvfrom(256)
            except ConnectionResetError:  # Windows: an earlier answer reached nobody
                continue
            except OSError:
                return
            saved = self.paired()
            if saved and at_home(where[0]) and data == f'lumi? {saved["id"]}'.encode():
                try: finder.sendto(b'lumi! ' + saved['id'].encode(), where)
                except OSError: pass

    # --- what the phone may ask for ---
    def _handle(self, phone, message):
        kind, focus = message.get('t'), self._ctrl.focus
        if kind == 'ping':
            phone.send({'t': 'pong'})
        elif kind == 'lumi' and message.get('at') in ('pc', 'phone'):
            self._lumi_to(message['at'])
        elif kind == 'focus':
            todo, now = message.get('do'), focus.snapshot()
            running = now and now['kind'] == 'focus'
            if todo == 'start' and type(message.get('minutes')) is int and 1 <= message['minutes'] <= 240:
                focus.start(message['minutes'])
            elif todo == 'pause' and running and not now['paused']: focus.toggle_pause()
            elif todo == 'resume' and running and now['paused']: focus.toggle_pause()
            elif todo == 'stop' and running: focus.stop()
            self.update()
        elif kind == 'pad': self._ctrl.pads.from_phone(phone, message)

    def hop(self, to):
        """From the PC: send Lumi to the phone, or call it back."""
        if to == 'phone' and not self._phone:
            return False
        self._lumi_to('phone' if to == 'phone' else 'pc')
        return True

    def _lumi_to(self, place):
        away = place == 'phone'
        with self._lock:
            changed, self.lumi_away = self.lumi_away != away, away
        if changed: self._ctrl.lumi_hopped(away)
        self.update()

    # --- telling the phone ---
    def noticed(self, state, data):
        """Every push to the island passes here; the ones the phone cares about send it the new state."""
        if state == 'focus_end' and (data or {}).get('finished') and data.get('kind') == 'focus':
            self._done = f'{self._run}-{self._ctrl.focus.session}'
        if state in ('focus_tick', 'focus_end', 'media', 'permission_requests') and self._phone:
            self.update()

    def snapshot(self):
        now = self._ctrl.focus.snapshot()
        focus = None
        if now and now['kind'] == 'focus':
            focus = {'id': f"{self._run}-{now['session']}", 'left': now['left'], 'total': now['total'], 'paused': now['paused']}
        media = self._ctrl.media.state or {}
        playing = bool(media.get('active') and media.get('playing'))
        return {'t': 'state', 'play': True, 'run': self._run, 'focus': focus, 'done': self._done, 'lumi': 'phone' if self.lumi_away else 'pc',
                'music': str(media.get('title') or 'Music')[:80] if playing else '',
                'agent': _hash(self._ctrl.permissions.state()[0]['id'])[:12] if self._ctrl.permissions.state() else ''}

    def update(self):
        phone = self._phone
        if not phone:
            return
        try:
            state = self.snapshot()
        except Exception as e:  # never let the phone get in the island's way
            print(f'Phone Link State Error: {e}')
            return
        # The phone counts down by itself, so the time left alone is no news
        news = {**state, 'focus': state['focus'] and {k: v for k, v in state['focus'].items() if k != 'left'}}
        with self._lock:
            if news == self._sent: return
            self._sent = news
            phone.send(state)

    def state(self):
        """For the Phone page in Lumi's window."""
        saved = self.paired()
        with self._lock:
            waiting = bool(self._secret and time.monotonic() < self._secret[1])
        return {'paired': bool(saved), 'name': saved['name'] if saved else '', 'since': saved.get('since', '') if saved else '',
                'connected': bool(self._phone), 'waiting': waiting, 'away': self.lumi_away, 'error': self.error if saved else ''}


def pc_name():
    return socket.gethostname()[:40]


def _lines(sock, until=None):
    """JSON objects, one a line. until: the moment, on the monotonic clock, by which the first must be complete."""
    waiting = b''
    while True:
        while b'\n' in waiting:
            line, waiting = waiting.split(b'\n', 1)
            message = json.loads(line)
            if not isinstance(message, dict): raise ValueError('not an object')
            until = None
            yield message
        if len(waiting) > MAX_LINE: raise ValueError('line too long')
        if until is not None:
            if time.monotonic() > until: raise ValueError('too slow')
        more = sock.recv(2048)
        if not more: return
        waiting += more
