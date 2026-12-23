"""Play on phone: the address of the Battle Realm's web copy, with your Lumi's look in it.

The look sits after the '#', which browsers never send to a server. The site is built by design/make_phone_site.py."""
import base64
import json

SITE = 'https://lumi-battle-arena.netlify.app/battle/index.html'


def my_look(room_text):
    """Only what the phone needs to draw your Lumi: its colour, accessory and what it is wearing."""
    try:
        room = json.loads(room_text)
        av, wd = room.get('av') or {}, room.get('wd') or {}
        eq = {k: i for k, i in (wd.get('eq') or {}).items() if i in (wd.get('own') or [])}
        return {'av': {k: av[k] for k in ('c', 'a') if k in av}, 'wd': {'own': list(eq.values()), 'eq': eq}}
    except (ValueError, TypeError, AttributeError):
        return {}


def address(room_text=''):
    look = my_look(room_text)
    if not look:
        return SITE
    packed = base64.urlsafe_b64encode(json.dumps(look, separators=(',', ':')).encode()).decode().rstrip('=')
    return f'{SITE}#me={packed}'
