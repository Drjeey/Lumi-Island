"""Your friendship with Lumi, and who Lumi is to you: a name, a personality, and a bond that grows with use.

The bond only ever grows. Time away costs nothing, and each kind of moment counts a few times a day at most, so
there's nothing to grind and nothing to lose. Moves and accessories unlock along the way; their drawings and
animations are in ui/ (lumi-bond.js, island.css)."""
import re
import threading
from datetime import date

# kind of moment: (points each time, how many times a day it counts)
MOMENTS = {
    'visit': (3, 1),    # the first start of the day
    'focus': (5, 6),    # a focus session finished
    'chat': (1, 5),     # a question answered
    'play': (1, 5),     # petting, a giggle, a squish
}
# points needed, the level's name, and what it unlocks
LEVELS = (
    {'at': 0, 'name': 'New friends', 'accessory': None, 'move': None},
    {'at': 20, 'name': 'Buddies', 'accessory': 'bow', 'move': 'wink'},
    {'at': 60, 'name': 'Good friends', 'accessory': 'flower', 'move': 'twirl'},
    {'at': 150, 'name': 'Best friends', 'accessory': 'crown', 'move': 'love'},
)
ACCESSORIES = {'bow': 'Bow tie', 'flower': 'Flower', 'crown': 'Crown'}
MOVES = {'wink': 'Wink', 'twirl': 'Twirl', 'love': 'Hearts'}

# name shown in Settings, and the tone asked of the AI in chat (how Lumi moves is in ui/lumi-bond.js)
PERSONALITIES = {
    'playful': {'label': 'Playful', 'tone': 'Your manner is cheerful and playful: warm, light, a little bouncy.'},
    'calm': {'label': 'Calm', 'tone': 'Your manner is calm and gentle: quiet, reassuring and brief, with no exclamation marks.'},
    'cheeky': {'label': 'Cheeky', 'tone': 'Your manner is cheeky: witty and lightly teasing, always kind, and never at '
                                          'the cost of a clear, correct answer.'},
}
DEFAULT_NAME = 'Lumi'
NAME_MAX = 20
_NAME = re.compile(r"[^\W_](?:[\w '\-]{0,%d})" % (NAME_MAX - 1))
_lock = threading.Lock()  # a focus session, a chat reply and a pat can arrive on different threads


def clean_name(value):
    """The name tidied up, DEFAULT_NAME for an empty one, or None if it isn't usable. It goes into the chat
    instructions, so only letters, digits, spaces, apostrophes and hyphens are allowed."""
    name = ' '.join(str(value or '').split())
    if not name:
        return DEFAULT_NAME
    return name if _NAME.fullmatch(name) else None


# "Lumi" on its own is the character; "Lumi Island" is the app and keeps its name
_CHARACTER = re.compile(r'\b[Yy]our Lumi\b|\bLumi\b(?! Island)')


def named(text, config):
    """Lumi's own words and labels, with the name you chose. Only for fixed text, never anything you or the AI wrote."""
    name = clean_name(config.get('pet_name')) or DEFAULT_NAME
    return text if name == DEFAULT_NAME else _CHARACTER.sub(lambda m: name, text)


def personality(config):
    value = config.get('personality')
    return value if value in PERSONALITIES else 'playful'


def persona_instruction(config):
    """What the chat model is told about this user's Lumi, added to Lumi's instructions."""
    name = clean_name(config.get('pet_name')) or DEFAULT_NAME
    named = '' if name == DEFAULT_NAME else f' The user has named you {name}: call yourself {name}.'
    return named + ' ' + PERSONALITIES[personality(config)]['tone']


def _points(config):
    try:
        return max(0, int(config.get('bond_points') or 0))
    except (TypeError, ValueError):
        return 0


def level_index(points):
    return max(i for i, level in enumerate(LEVELS) if points >= level['at'])


def state(config):
    """Where the friendship stands, for the island and Settings."""
    points = _points(config)
    index = level_index(points)
    reached = LEVELS[:index + 1]
    following = LEVELS[index + 1] if index + 1 < len(LEVELS) else None
    return {'points': points, 'level': index + 1, 'name': LEVELS[index]['name'],
            'from': LEVELS[index]['at'], 'next': dict(following) if following else None,
            'accessories': [lv['accessory'] for lv in reached if lv['accessory']],
            'moves': [lv['move'] for lv in reached if lv['move']]}


def worn_accessory(config):
    value = config.get('accessory')
    return value if value in state(config)['accessories'] else 'none'


def snack_for(minutes, waiting=''):
    """The treat a finished focus session earns: a strawberry from 15 minutes, cake from 45. One waits at a time,
    and a bigger one is never swapped for a smaller one. Lumi never gets hungry; this is only ever a bonus."""
    if minutes >= 45 or waiting == 'cake':
        return 'cake'
    return 'strawberry' if minutes >= 15 else waiting


def award(config, kind, today=None):
    """Counts one moment. Returns the new level (as state() does) when this moment reached it, otherwise None."""
    if kind not in MOMENTS:
        return None
    points, per_day = MOMENTS[kind]
    day = (today or date.today()).isoformat()
    with _lock:
        counts = config.get('bond_today')
        counts = dict(counts) if isinstance(counts, dict) and counts.get('date') == day else {'date': day}
        if counts.get(kind, 0) >= per_day:
            return None
        counts[kind] = counts.get(kind, 0) + 1
        before = level_index(_points(config))
        config['bond_today'] = counts
        config['bond_points'] = _points(config) + points
        reached = level_index(config['bond_points'])
        new_level = reached > before
        # A new accessory goes straight on, unless you're already wearing one
        if new_level and LEVELS[reached]['accessory'] and config.get('accessory') in (None, '', 'none'):
            config['accessory'] = LEVELS[reached]['accessory']
        config.save()
    return state(config) if new_level else None
