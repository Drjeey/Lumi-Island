"""Draws the Lumi scenes at the top of each page of the Lumi window: ui/art/*.svg.

Run: python design/make_scenes.py
All artwork is Lumi's own, built from the shapes below. Lumi follows design/lumi-model-sheet.png:
a soft lopsided blob, pill eyes with two glints, faint blush, no limbs, no outline.
"""
import math
import random
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / 'ui' / 'art'
W, H = 960, 300
SIDE = 240  # extra scenery each side: narrow places show the middle 960, wide windows show more
INK = '#1C1C1E'


def tag(name, inner=None, **attrs):
    text = ' '.join(f'{key.rstrip("_").replace("_", "-")}="{value}"' for key, value in attrs.items())
    return f'<{name} {text}/>' if inner is None else f'<{name} {text}>{inner}</{name}>'


def path(d, fill='none', **attrs):
    return tag('path', d=d, fill=fill, **attrs)


def circle(x, y, r, fill, **attrs):
    return tag('circle', cx=x, cy=y, r=r, fill=fill, **attrs)


def ellipse(x, y, rx, ry, fill, **attrs):
    return tag('ellipse', cx=x, cy=y, rx=rx, ry=ry, fill=fill, **attrs)


def rect(x, y, w, h, fill, r=0, **attrs):
    if x == 0 and w == W:  # sky, floors and desks run the full canvas
        x, w = -SIDE, W + 2 * SIDE
    return tag('rect', x=x, y=y, width=w, height=h, rx=r, fill=fill, **attrs)


def line(d, colour, width, **attrs):
    return path(d, stroke=colour, stroke_width=width, stroke_linecap='round', stroke_linejoin='round', **attrs)


def group(inner, x=0, y=0, scale=1, turn=0):
    return tag('g', ''.join(inner), transform=f'translate({x} {y}) rotate({turn}) scale({scale})')


# --- Lumi ---------------------------------------------------------------------------------------------------------
BODY = 'M31 1C47 1 59 14 59 28C59 42 46 49 29 49C13 49 1 39 1 27C1 12 15 1 31 1Z'
SHADE = {'#F2F2F7': '#D3D3E4', '#FFD9C4': '#EDBBA0', '#C9F0DA': '#9FD6BA', '#CFE2FF': '#A6C4EF',
         '#E2D6FF': '#C0ACEE', '#FFF0B8': '#EFD67F', '#F5B83D': '#D99A1F'}


def lumi(x, y, size, mood='idle', colour='#F2F2F7', turn=0, look=0, wear=()):
    """Lumi with its feet-line at (x, y), `size` pixels wide."""
    k = size / 60
    name = f'b{colour[1:]}'
    parts = [tag('defs', tag('radialGradient', tag('stop', offset='0', stop_color='#FFFFFF')
                             + tag('stop', offset='0.55', stop_color=colour)
                             + tag('stop', offset='1', stop_color=SHADE[colour]), id=name, cx='0.35', cy='0.28', r='0.8')),
             path(BODY, f'url(#{name})', stroke=SHADE[colour], stroke_width=0.8)]
    eyes = []
    for cx in (21.5, 38.5):
        ex = cx + look
        if mood == 'happy':
            eyes.append(line(f'M{ex - 4} 22Q{ex} 16 {ex + 4} 22', INK, 2.4))
        elif mood == 'sleepy':
            eyes.append(line(f'M{ex - 4} 21Q{ex} 25 {ex + 4} 21', INK, 2.4))
        else:
            h = 13 if mood == 'wow' else 11
            eyes += [rect(ex - 3.8, 21 - h / 2, 7.6, h, INK, 3.8), circle(ex + 1.2, 19 - h / 8, 1.7, '#FFFFFF'),
                     circle(ex - 1.4, 21 + h / 3.4, 0.8, '#FFFFFF')]
    parts += eyes
    parts += [ellipse(cx, 29.5, 3.8, 2.2, '#FF8FA3', opacity=0.5) for cx in (13, 48)]
    if mood == 'wow':
        parts.append(ellipse(30 + look, 32, 2.4, 2.8, INK))
    if mood == 'happy':
        parts.append(path(f'M{26 + look} 30Q{30 + look} 37 {34 + look} 30Z', '#5B2A3A'))
    for item in wear:
        parts.append(WEAR[item]())
    return ellipse(x, y + 1, size * 0.42, size * 0.07, '#000000', opacity=0.18) + group(parts, x - 30 * k, y - 49 * k, k, turn)


def glasses():
    return ''.join(circle(cx, 21, 8.2, '#BFE3FF', fill_opacity=0.18, stroke=INK, stroke_width=1.6) for cx in (21.5, 38.5)) \
        + line('M29.7 20Q30 18.5 30.3 20M13.3 20L6 17M46.7 20L54 17', INK, 1.6)


def grad_cap():
    return path('M30 -9L52 -1L30 7L8 -1Z', '#2E2A5C') + path('M18 3Q30 11 42 3L42 8Q30 15 18 8Z', '#423C82') \
        + line('M48 0L49 12', '#F5B83D', 1.4) + circle(49, 13, 2, '#F5B83D')


def party_hat():
    return path('M22 5L33 -18L44 8Z', '#FF6F91') + line('M26 -3L39 -2M24 3L42 4', '#FFE08A', 2.4) + circle(33, -19, 3.6, '#FFE08A')


def explorer_hat():
    return ellipse(31, 6, 25, 4.5, '#A9763F') + path('M18 6Q18 -9 31 -9Q44 -9 44 6Z', '#C08C50') + rect(18.5, 0, 25, 4, '#6E4A28')


def antenna():
    return line('M31 2Q34 -8 30 -13', '#8E8AA8', 2) + circle(30, -15, 4, '#5EE6E0') + circle(28.8, -16.2, 1.3, '#FFFFFF')


def headphones():
    return line('M3 24Q4 -7 31 -6Q57 -6 57 24', '#4B3F72', 4) + rect(-1, 18, 8, 15, '#FF6F91', 4) + rect(53, 18, 8, 15, '#FF6F91', 4)


def hard_hat():
    return path('M13 8Q15 -10 31 -10Q47 -10 49 8Z', '#FFC83D') + rect(8, 6, 46, 5, '#F2B21C', 2.5) + rect(28, -10, 6, 15, '#FFDD7A', 2)


def cat_ears():
    return path('M8 12L10 -6L24 4Z', '#F2F2F7') + path('M52 12L52 -6L38 4Z', '#F2F2F7') \
        + path('M11 7L12 -1L19 4Z', '#FF9DB4') + path('M49 7L50 -1L43 4Z', '#FF9DB4')


def bunny_ears():
    return ellipse(20, -4, 5, 13, '#F4F1FA') + ellipse(20, -3, 2.2, 9, '#FFB3C6') \
        + group([ellipse(0, 0, 5, 13, '#F4F1FA'), ellipse(0, 1, 2.2, 9, '#FFB3C6')], 42, -3, 1, 20)


def beret():
    return ellipse(25, 2, 21, 8, '#E5484D', transform='rotate(-12 25 2)') + circle(22, -7, 3, '#E5484D')


WEAR = {f.__name__: f for f in (beret, glasses, grad_cap, party_hat, explorer_hat, antenna, headphones, hard_hat, cat_ears, bunny_ears)}


# --- scenery -------------------------------------------------------------------------------------------------------
def sky(top, bottom):
    return tag('defs', tag('linearGradient', tag('stop', offset='0', stop_color=top) + tag('stop', offset='1', stop_color=bottom),
                           id='sky', x1=0, y1=0, x2=0, y2=1)) + rect(0, 0, W, H, 'url(#sky)')


def hill(y, bumps, colour):
    d = f'M{-SIDE} {H}L{-SIDE} {y + bumps[0]}L0 {y + bumps[0]}'
    step = W / (len(bumps) - 1)
    for i in range(1, len(bumps)):
        d += f'C{step * (i - .5):.0f} {y + bumps[i - 1]} {step * (i - .5):.0f} {y + bumps[i]} {step * i:.0f} {y + bumps[i]}'
    return path(d + f'L{W + SIDE} {y + bumps[-1]}L{W + SIDE} {H}Z', colour)


def sparkle(x, y, r, colour='#FFFFFF', opacity=0.9):
    return path(f'M{x} {y - r}Q{x} {y} {x + r} {y}Q{x} {y} {x} {y + r}Q{x} {y} {x - r} {y}Q{x} {y} {x} {y - r}Z', colour, opacity=opacity)


def stars(seed, count, height=180):
    rnd = random.Random(seed)
    across = lambda: rnd.randrange(-SIDE, W + SIDE)
    return ''.join(sparkle(across(), rnd.randrange(height), rnd.choice((3, 4, 6)), '#FFF6C9', 0.8) for _ in range(count * 3 // 2)) \
        + ''.join(circle(across(), rnd.randrange(height), 1.2, '#FFFFFF', opacity=0.6) for _ in range(count * 9 // 2))


def cloud(x, y, k=1, colour='#FFFFFF', opacity=0.95):
    return group([ellipse(0, 0, 46, 15, colour), circle(-14, -9, 17, colour), circle(13, -13, 22, colour),
                  circle(34, -3, 12, colour)], x, y, k).replace('<g ', f'<g opacity="{opacity}" ', 1)


def leaf(x, y, length, turn, colour):
    return group([path(f'M0 0C{length * .35} {-length * .45} {length * .8} {-length * .3} {length} 0'
                       f'C{length * .8} {length * .3} {length * .35} {length * .45} 0 0Z', colour),
                  line(f'M4 0L{length * .8} 0', '#FFFFFF', 1, opacity=0.25)], x, y, 1, turn)


def plant(x, y, k, colour):
    return group([leaf(0, 0, 54, turn, colour) for turn in (-160, -125, -95, -62, -25)], x, y, k)


def tree(x, y, k, dark, light):
    return group([rect(-7, -60, 14, 60, '#6B4A3A', 5), circle(0, -92, 42, dark), circle(-26, -68, 30, dark),
                  circle(27, -70, 28, dark), circle(-10, -102, 26, light), circle(20, -84, 18, light)], x, y, k)


def flower(x, y, colour, k=1):
    return group([line('M0 0L0 -16', '#3E8E5A', 2)] + [circle(5.5 * math.cos(a), -20 + 5.5 * math.sin(a), 4.5, colour)
                 for a in (i * math.tau / 5 for i in range(5))] + [circle(0, -20, 3.4, '#FFD54A')], x, y, k)


def book(x, y, w, colour, h=22, turn=0):
    return group([rect(0, 0, w, h, colour, 4), rect(w * .06, 4, w * .9, h - 8, '#FFF7E6', 2),
                  rect(0, 0, 12, h, colour, 4), line(f'M18 {h / 2}L{w * .8} {h / 2}', '#D9CBB0', 1.5)], x, y, 1, turn)


def paper(x, y, w, h, turn, lines=3, accent='#7C6CF2'):
    inner = [rect(-w / 2, -h / 2, w, h, '#FFFDF6', 8), rect(-w / 2 + 9, -h / 2 + 10, w * .45, 6, accent, 3)]
    inner += [rect(-w / 2 + 9, -h / 2 + 24 + i * 11, w - 18 - (i % 2) * 14, 4, '#D8D3E6', 2) for i in range(lines)]
    return group(inner, x, y, 1, turn)


def bubble(x, y, w, h, colour, content=''):
    return group([rect(0, 0, w, h, colour, h / 2.4), path(f'M{w * .22} {h - 3}L{w * .12} {h + 16}L{w * .4} {h - 3}Z', colour), content], x, y)


def gear(x, y, r, colour, hole):
    teeth = ''.join(group([rect(-r * .17, -r * 1.32, r * .34, r * .5, colour, 3)], 0, 0, 1, a) for a in range(0, 360, 45))
    return group([teeth, circle(0, 0, r, colour), circle(0, 0, r * .42, hole)], x, y)


def confetti(seed, count):
    rnd = random.Random(seed)
    colours = ('#FF6F91', '#FFD54A', '#5EE6A8', '#6FB4FF', '#C39BFF')
    return ''.join(group([rect(-3, -6, 6, 12, rnd.choice(colours), 2)], rnd.randrange(-SIDE, W + SIDE), rnd.randrange(210), 1, rnd.randrange(180))
                   for _ in range(count * 3 // 2))


# --- scenes --------------------------------------------------------------------------------------------------------
def home():
    return [sky('#8FD3FF', '#FFE3C2'), circle(790, 72, 38, '#FFF1A8'), circle(790, 72, 56, '#FFF1A8', opacity=0.35),
            cloud(150, 70, 1.1), cloud(520, 52, .8), cloud(885, 135, .7, opacity=0.8),
            hill(200, (10, -40, 15, -25, 5), '#A8DDB5'), hill(228, (-5, 12, -34, 18, -8), '#74C69D'),
            tree(110, 262, 1, '#3F9E72', '#5FBF8E'), tree(180, 268, .65, '#378A63', '#54AE80'), tree(870, 258, .9, '#3F9E72', '#5FBF8E'),
            hill(262, (4, -14, 8, -18, 10), '#4FA97C'),
            ''.join(flower(x, 288, c) for x, c in ((60, '#FF8FA3'), (235, '#FFFFFF'), (330, '#C39BFF'), (640, '#FF8FA3'), (735, '#FFFFFF'), (915, '#FFB35C'))),
            rect(405, 48, 150, 34, '#0B0B0D', 17), circle(428, 65, 6, '#5EE6A8'), rect(444, 61, 80, 8, '#4A4A55', 4),
            lumi(480, 262, 150, 'happy'), lumi(352, 270, 66, 'idle', '#FFD9C4', look=3, wear=('cat_ears',)),
            lumi(612, 272, 60, 'wow', '#E2D6FF', look=-3, wear=('bunny_ears',)),
            sparkle(395, 128, 13), sparkle(580, 105, 9), sparkle(262, 150, 7)]


def deadlines():
    return [sky('#2B2354', '#7A4E8C'), stars(2, 22), circle(130, 78, 34, '#FFF1C1'), circle(146, 68, 30, '#3A2C62'),
            rect(0, 232, W, 68, '#4A2F4F'), rect(0, 232, W, 8, '#6A4268'),
            rect(640, 40, 250, 192, '#3A2550', 10), ''.join(rect(656 + i * 19, 56 + (i % 3) * 4, 15, 66 - (i % 3) * 4, c, 3)
                                                      for i, c in enumerate(('#FF6F91', '#FFD54A', '#6FB4FF', '#5EE6A8', '#C39BFF', '#FF9F68') * 2)),
            rect(648, 122, 234, 8, '#6A4268'), book(668, 152, 90, '#6FB4FF'), book(676, 130 + 44, 100, '#FF6F91'), plant(840, 214, .8, '#5BC48B'), rect(822, 210, 38, 22, '#E07A5F', 5),
            book(378, 214, 200, '#6C5CE7', 24), book(392, 192, 176, '#FF7B72', 22, -1), book(384, 170, 188, '#2EB88A', 22, 1),
            circle(300, 120, 80, '#FFD98A', opacity=0.16), line('M268 232L268 150L300 118', '#C9B4E8', 7),
            path('M285 100L336 132L318 150Z', '#FFB35C'), ellipse(268, 232, 30, 7, '#C9B4E8'),
            lumi(478, 171, 124, 'idle', wear=('glasses', 'grad_cap')),
            paper(210, 175, 66, 50, -12, 2), paper(602, 120, 70, 54, 10, 2, '#FF6F91'), paper(580, 215, 56, 42, -6, 1, '#2EB88A'),
            sparkle(400, 74, 11), sparkle(556, 52, 7)]


def ask():
    dots = ''.join(circle(34 + i * 22, 28, 6, '#FFFFFF') for i in range(3))
    mark = line('M33 22Q34 12 45 12Q56 13 54 23Q53 28 45 31L45 36', '#FFFFFF', 6) + circle(45, 48, 4.5, '#FFFFFF')
    return [sky('#6FD6D0', '#D9F7E4'), cloud(130, 235, 2, opacity=0.9), cloud(480, 285, 3), cloud(850, 240, 2.2, opacity=0.9),
            cloud(250, 55, .8, opacity=0.7), cloud(760, 45, .9, opacity=0.7),
            bubble(250, 76, 112, 56, '#7C6CF2', dots), bubble(615, 52, 90, 62, '#FF8A65', mark), bubble(690, 160, 130, 44, '#FFFFFF',
            rect(20, 14, 90, 5, '#BFD8D5', 2.5) + rect(20, 26, 62, 5, '#BFD8D5', 2.5)),
            line('M95 150Q150 100 205 160', '#FFFFFF', 2.5, stroke_dasharray='3 9'), path('M200 150L250 168L206 174L214 163Z', '#FFFFFF'),
            lumi(470, 232, 150, 'wow', look=3), circle(556, 192, 36, '#CFF0FF', fill_opacity=0.45, stroke='#2E5B7A', stroke_width=9),
            line('M582 219L612 250', '#2E5B7A', 12), line('M537 178Q546 166 560 166', '#FFFFFF', 4),
            sparkle(405, 70, 14, '#FFFFFF'), sparkle(580, 118, 8), sparkle(160, 100, 9)]


def reminders():
    cells = ''.join(rect(14 + c * 26, 40 + r * 22, 18, 14, '#FF6F91' if (c, r) == (3, 1) else '#E7E2F3', 4) for c in range(5) for r in range(3))
    return [sky('#FFD59E', '#FFF1D6'), circle(170, 205, 52, '#FF9F68'), cloud(300, 60, .9), cloud(720, 80, 1.1),
            hill(205, (0, -30, 10, -45, 0), '#F2A65A'), hill(235, (-8, 14, -22, 8, -20), '#D9824B'),
            path('M410 300C440 262 560 258 536 232C520 214 600 208 660 205L676 208C630 218 566 220 590 238C620 262 530 276 560 300Z', '#FFE8BF'),
            line('M662 206L662 130', '#7A4A33', 5), path('M662 130L718 144L662 160Z', '#FF5D73'),
            group([rect(0, 0, 156, 112, '#FFFFFF', 12), rect(0, 0, 156, 28, '#7C6CF2', 12), rect(0, 18, 156, 10, '#7C6CF2'),
                   circle(34, 6, 6, '#4B3F9E'), circle(122, 6, 6, '#4B3F9E'), cells, line('M95 69L101 75L113 61', '#FFFFFF', 4)], 195, 112, 1, -6),
            tree(850, 268, .95, '#B5613E', '#D9824B'), tree(910, 272, .6, '#A0522D', '#C97440'),
            plant(80, 300, 1, '#8E5A3C'),
            lumi(475, 266, 132, 'happy'), circle(762, 105, 34, '#FFFFFF', stroke='#4B3F72', stroke_width=7),
            line('M762 105L762 84M762 105L778 112', '#4B3F72', 5), circle(736, 76, 9, '#FF6F91'), circle(788, 76, 9, '#FF6F91'),
            sparkle(400, 130, 12, '#FFFFFF'), sparkle(560, 95, 9, '#FFFFFF')]


def workspaces():
    return [sky('#14183A', '#3B2A6B'), stars(5, 30, 280),
            circle(165, 90, 46, '#FF8A65'), ellipse(165, 90, 78, 17, 'none', stroke='#FFD54A', stroke_width=7), path('M122 74Q165 36 208 74Q165 62 122 74Z', '#FF8A65'),
            circle(836, 206, 70, '#5E7CE2'), circle(812, 186, 15, '#4C66C4'), circle(858, 232, 10, '#4C66C4'), circle(860, 180, 7, '#4C66C4'),
            circle(300, 232, 14, '#C39BFF'), circle(700, 55, 9, '#5EE6A8'),
            group([path('M-34 62Q-70 78 -66 122L-30 100Z', '#FF6F91'), path('M34 62Q70 78 66 122L30 100Z', '#FF6F91'),
                   path('M-20 104Q0 176 20 104Z', '#FFD54A'), path('M-10 104Q0 146 10 104Z', '#FF8A3D'),
                   path('M0 -122C54 -86 52 40 34 104L-34 104C-52 40 -54 -86 0 -122Z', '#F4F1FA'),
                   path('M0 -122C22 -108 34 -88 39 -68L-39 -68C-34 -88 -22 -108 0 -122Z', '#FF6F91'),
                   circle(0, -12, 38, '#3B2A6B', stroke='#7C6CF2', stroke_width=8)], 485, 152, 1, 22),
            group([lumi(0, 24, 58, 'wow')], 489, 139, 1, 12),
            ''.join(circle(x, y, r, '#FFFFFF', opacity=0.5) for x, y, r in ((410, 265, 18), (385, 285, 26), (350, 298, 20), (430, 292, 15))),
            rect(595, 70, 56, 46, '#FFFDF6', 8), rect(595, 70, 56, 12, '#6FB4FF', 6), rect(604, 92, 30, 5, '#D8D3E6', 2),
            path('M312 105L326 105L332 112L356 112L356 142L312 142Z', '#FFD54A'), circle(668, 190, 22, '#5EE6A8'),
            line('M646 190L690 190M668 168Q654 190 668 212Q682 190 668 168', '#1E7A58', 3)]


def files():
    return [sky('#FFE1A8', '#FFF6E0'), circle(480, 150, 118, '#FFFFFF', opacity=0.5), rect(0, 238, W, 62, '#C98B5B'), rect(0, 238, W, 9, '#DDA574'),
            ''.join(paper(x, y, 70, 88, t, 4, c) for x, y, t, c in ((150, 120, -16, '#7C6CF2'), (268, 80, 9, '#FF6F91'), (700, 92, -8, '#2EB88A'), (822, 134, 15, '#FF8A3D'))),
            path('M110 238L110 190L152 190L164 202L240 202L240 238Z', '#FFC83D'), rect(712, 214, 130, 24, '#6FB4FF', 5), rect(724, 194, 112, 20, '#FF6F91', 5),
            lumi(480, 240, 140, 'idle', wear=('glasses',)), group([paper(0, 0, 92, 62, 0, 2)], 482, 232, 1, -3),
            plant(906, 238, .8, '#5BC48B'), sparkle(395, 90, 12, '#FF8A3D'), sparkle(575, 66, 9, '#7C6CF2')]


def capture():
    corners = 'M318 80L318 52L346 52M614 52L642 52L642 80M642 226L642 254L614 254M346 254L318 254L318 226'
    return [sky('#CDB8FF', '#F6EDFF'), rect(0, 240, W, 60, '#8E78C9'), rect(0, 240, W, 9, '#A794DB'),
            line('M800 288L826 120L852 288M826 130L826 96', '#8A5A3B', 8), rect(770, 100, 114, 86, '#FFFDF6', 6),
            circle(808, 134, 12, '#FFD54A'), path('M776 180L812 146L838 168L856 152L878 180Z', '#74C69D'),
            rect(120, 90, 108, 76, '#FFFFFF', 6, transform='rotate(-9 174 128)'), rect(128, 98, 92, 52, '#8FD3FF', 3, transform='rotate(-9 174 128)'),
            rect(212, 150, 90, 68, '#FFFFFF', 6, transform='rotate(8 257 184)'), rect(219, 157, 76, 44, '#FFB3C6', 3, transform='rotate(8 257 184)'),
            lumi(480, 242, 138, 'happy', wear=('beret',)), line(corners, '#5B45B0', 8),
            rect(566, 192, 92, 62, '#3B3560', 12), rect(582, 182, 30, 14, '#3B3560', 5), circle(612, 223, 22, '#BFE3FF', stroke='#9C8CFF', stroke_width=7),
            circle(605, 216, 6, '#FFFFFF'), sparkle(380, 84, 13), sparkle(590, 104, 9), sparkle(700, 60, 11, '#5B45B0')]


def voice():
    def note(x, y, c):
        return ellipse(x, y, 10, 8, c) + line(f'M{x + 9} {y}L{x + 9} {y - 34}Q{x + 22} {y - 30} {x + 24} {y - 18}', c, 5)
    return [sky('#241B4F', '#6A3E8E'), path('M330 0L250 252L520 252Z', '#FF8FA3', opacity=0.18), path('M630 0L440 252L710 252Z', '#6FB4FF', opacity=0.18),
            ''.join(rect(40 + i * 24, 210 - h, 14, h, c, 7, opacity=0.8) for i, (h, c) in enumerate(zip((30, 62, 44, 90, 56, 104, 70, 40), ('#5EE6E0', '#9C8CFF') * 4))),
            ''.join(rect(736 + i * 24, 210 - h, 14, h, c, 7, opacity=0.8) for i, (h, c) in enumerate(zip((48, 84, 100, 58, 92, 40, 66, 28), ('#9C8CFF', '#5EE6E0') * 4))),
            rect(0, 244, W, 56, '#3A2560'), ellipse(480, 252, 190, 18, '#5B3C86'),
            lumi(462, 248, 140, 'happy', wear=('headphones',)), line('M566 252L566 188L546 174', '#C9CEE0', 7), circle(540, 168, 17, '#FF6F91'),
            line('M529 162L551 174M528 172L543 181', '#C93F65', 3), note(300, 110, '#FFD54A'), note(646, 92, '#5EE6A8'), note(372, 62, '#FF8FA3'),
            sparkle(600, 54, 10), sparkle(220, 66, 8)]


def meetings():
    flame = path('M480 168C512 196 522 214 512 232C504 250 456 250 448 232C438 212 462 204 466 188C476 200 482 190 480 168Z', '#FF8A3D')
    inner = path('M480 204C496 220 498 232 490 240C484 246 470 244 468 234C466 224 478 220 480 204Z', '#FFD54A')
    pines = ''.join(path(f'M{x} {y - h}L{x + h * .34} {y - h * .45}L{x + h * .18} {y - h * .45}L{x + h * .46} {y}L{x - h * .46} {y}L{x - h * .18} {y - h * .45}L{x - h * .34} {y - h * .45}Z', c)
                    for x, y, h, c in ((60, 262, 170, '#1E5A55'), (150, 258, 120, '#174A4A'), (232, 262, 88, '#1E5A55'), (736, 262, 100, '#1E5A55'), (826, 258, 150, '#174A4A'), (912, 266, 190, '#1E5A55')))
    return [sky('#0F1D3D', '#2F5173'), stars(13, 22, 150), circle(760, 56, 26, '#FFF1C1'), hill(220, (0, -22, 8, -18, 6), '#1B3A4C'), pines,
            hill(252, (4, -6, 6, -8, 4), '#24473F'), circle(480, 222, 105, '#FFB35C', opacity=0.14), circle(480, 224, 68, '#FFB35C', opacity=0.16),
            line('M444 252L516 236M444 236L516 252', '#6B4A3A', 11), flame, inner,
            lumi(358, 256, 96, 'happy', '#FFD9C4', look=4), lumi(604, 254, 104, 'idle', look=-4, wear=('explorer_hat',)),
            lumi(278, 270, 62, 'idle', '#C9F0DA', look=4), lumi(688, 272, 58, 'sleepy', '#E2D6FF'),
            sparkle(470, 140, 5, '#FFD54A'), sparkle(500, 118, 4, '#FFB35C')]


def saved():
    shelves = ''.join(rect(x, 38, 196, 184, '#7A4A33', 10) + ''.join(rect(x + 14 + i * 17, 56 + row * 84 + (i % 3) * 5, 13, 54 - (i % 3) * 5,
                      ('#FF6F91', '#FFD54A', '#6FB4FF', '#5EE6A8', '#C39BFF')[(i + row) % 5], 3) for row in (0, 1) for i in range(10))
                      + rect(x + 8, 110, 180, 9, '#A9763F') + rect(x + 8, 194, 180, 9, '#A9763F') for x in (64, 700))
    return [sky('#FFCFA3', '#FFEBD2'), shelves, rect(0, 236, W, 64, '#B9714E'), rect(0, 236, W, 9, '#D08C66'),
            path('M388 190Q392 146 480 146Q568 146 572 190Z', '#8A5A3B'), circle(480, 178, 74, '#FFD54A', opacity=0.35),
            lumi(480, 208, 104, 'wow'), rect(382, 190, 196, 62, '#A9763F', 10), rect(382, 190, 196, 14, '#C99A6B', 5),
            rect(466, 196, 28, 30, '#FFC83D', 6), circle(480, 210, 4, '#7A4A33'),
            paper(330, 160, 50, 62, -14, 3), paper(636, 140, 50, 62, 12, 3, '#FF6F91'), sparkle(404, 100, 13, '#FFFFFF'),
            sparkle(560, 82, 10, '#FFFFFF'), sparkle(610, 210, 8, '#FFFFFF')]


def envelope(x, y, w, turn, colour='#FFFDF6'):
    h = w * .66
    return group([rect(-w / 2, -h / 2, w, h, colour, 8), line(f'M{-w / 2 + 6} {-h / 2 + 6}L0 {h * .08}L{w / 2 - 6} {-h / 2 + 6}', '#C9BFDD', 3),
                  circle(0, h * .08, w * .09, '#FF6F91')], x, y, 1, turn)


def mail():
    post = rect(718, 150, 14, 92, '#8A5A3B', 5) + path('M668 92Q668 62 724 62Q780 62 780 92L780 156L668 156Z', '#E5484D') \
        + rect(690, 96, 68, 10, '#7A2A2E', 5) + line('M780 98L806 98L806 72', '#FFC83D', 7) + path('M806 72L834 80L806 90Z', '#FFC83D')
    return [sky('#9DD6FF', '#EAF7FF'), cloud(190, 62, 1), cloud(600, 46, .8), cloud(880, 90, .9), hill(214, (8, -28, 12, -22, 6), '#A8DDB5'),
            hill(250, (-4, 10, -16, 8, -6), '#74C69D'), tree(90, 262, .9, '#3F9E72', '#5FBF8E'), post,
            lumi(440, 258, 140, 'happy', wear=('explorer_hat',)), envelope(520, 226, 92, -6),
            envelope(250, 150, 80, -14), envelope(318, 76, 56, 10), envelope(620, 132, 60, 12), line('M268 188Q300 232 360 232', '#FFFFFF', 3, stroke_dasharray='3 10'),
            ''.join(flower(x, 290, c) for x, c in ((180, '#FF8FA3'), (330, '#FFFFFF'), (650, '#C39BFF'), (860, '#FFD54A'))),
            sparkle(380, 112, 12), sparkle(560, 92, 9)]


def calculate():
    chalk = '#F4F7EE'
    sums = (line('M232 70L232 102M216 86L248 86', chalk, 5) + line('M290 74L316 100M316 74L290 100', chalk, 5)
            + line('M228 140L260 140M228 156L260 156', chalk, 5) + circle(300, 134, 4, chalk) + line('M286 148L314 148', chalk, 5) + circle(300, 162, 4, chalk)
            + line('M650 100L690 60L730 100Z', chalk, 4) + line('M656 170Q676 120 696 150T740 130', '#FFD54A', 4))
    return [sky('#9ED9C8', '#E2F6EE'), rect(180, 30, 600, 192, '#C99A6B', 14), rect(194, 44, 572, 164, '#2F6B58', 6), sums,
            rect(0, 238, W, 62, '#5A9C88'), rect(0, 238, W, 9, '#79B5A2'),
            lumi(480, 242, 132, 'idle', look=-3, wear=('glasses',)), line('M566 218L628 120', '#E0B684', 6), circle(630, 117, 5, '#FF6F91'),
            circle(110, 214, 24, '#FF6F91'), rect(62, 160, 44, 44, '#6FB4FF', 6), circle(852, 214, 24, '#FFD54A'),
            path('M880 238L912 184L944 238Z', '#C39BFF'), sparkle(420, 74, 11, '#FFD54A'), sparkle(548, 92, 8, '#FFFFFF')]


def agents():
    code = ''.join(rect(x, y, w, 7, c, 3.5) for x, y, w, c in ((90, 62, 90, '#5EE6A8'), (110, 80, 130, '#6FB4FF'), (110, 98, 70, '#C39BFF'),
                                                               (190, 98, 60, '#FFD54A'), (90, 116, 40, '#5EE6A8'), (730, 55, 110, '#6FB4FF'),
                                                               (750, 73, 80, '#FF6F91'), (750, 91, 130, '#5EE6A8'), (730, 109, 60, '#C39BFF')))
    return [sky('#101B33', '#243B55'), rect(366, 26, 228, 120, '#0C1428', 14), stars(7, 5, 110), circle(552, 62, 18, '#FFF1C1'), line('M480 26L480 146M366 86L594 86', '#2F4A6B', 7),
            code, rect(0, 238, W, 62, '#6B4A5E'), rect(0, 238, W, 9, '#8C6279'),
            lumi(415, 240, 140, 'idle', look=4, wear=('glasses', 'headphones')),
            group([rect(0, 0, 124, 82, '#C9CEE0', 10), rect(8, 8, 108, 66, '#18213D', 6), circle(62, 41, 11, '#5EE6A8', opacity=0.9)], 505, 160),
            rect(488, 240, 160, 12, '#AEB4CC', 6),
            rect(700, 198, 40, 42, '#FF8A65', 8), line('M740 208Q758 210 752 224Q748 230 740 228', '#FF8A65', 6),
            line('M710 190Q702 178 712 168M726 190Q718 178 728 166', '#FFFFFF', 3, opacity=0.5),
            rect(190, 212, 46, 28, '#E07A5F', 6), plant(213, 214, .9, '#5BC48B'),
            line('M262 150L284 166L262 182', '#5EE6A8', 7), line('M312 150L290 166L312 182', '#5EE6A8', 7, opacity=0.35)]


def general():
    return [sky('#BFD7FF', '#EEF3FF'), gear(150, 100, 52, '#8FA8E8', '#D9E5FF'), gear(232, 158, 34, '#FFB35C', '#E3ECFF'), gear(826, 86, 44, '#C39BFF', '#E6EEFF'),
            gear(890, 150, 26, '#5EC8A8', '#E9F0FF'), rect(0, 236, W, 64, '#7D8BC4'), rect(0, 236, W, 9, '#9AA7DA'),
            rect(300, 70, 360, 12, '#C99A6B', 6), rect(318, 44, 30, 26, '#FF6F91', 6), rect(356, 36, 22, 34, '#6FB4FF', 6), rect(600, 40, 38, 30, '#5EE6A8', 8),
            group([line('M0 0L0 66', '#8A5A3B', 13), rect(-30, -16, 60, 26, '#8A93B2', 7)], 305, 160, 1, -28),
            group([line('M0 -4L0 74', '#8A93B2', 14), path('M-20 -34Q-30 -4 0 0Q30 -4 20 -34L9 -30L9 -14L-9 -14L-9 -30Z', '#8A93B2')], 668, 165, 1, 25),
            lumi(480, 240, 146, 'happy', wear=('hard_hat',)),
            rect(574, 212, 66, 26, '#FF7B72', 6), line('M592 212Q607 192 622 212', '#C9524A', 6), rect(574, 220, 66, 6, '#C9524A'),
            sparkle(400, 128, 12, '#FFD54A'), sparkle(562, 108, 9, '#7C6CF2')]


def lumi_page():
    bulbs = ''.join(circle(x, y, 8, '#FFF1A8') + circle(x, y, 15, '#FFF1A8', opacity=0.3)
                    for x, y in [(372 + i * 43, 30) for i in range(6)] + [(366, 70 + i * 45) for i in range(4)] + [(594, 70 + i * 45) for i in range(4)])
    return [sky('#F7A8C4', '#FFE1D0'), ''.join(rect(x, 0, 34, 240, '#E56B95', 17, opacity=0.55 if x % 68 else 0.8) for x in (-102, -68, -34, 0, 34, 68, 858, 892, 926, 960, 994, 1028)),
            rect(0, 240, W, 60, '#B9627F'), ''.join(line(f'M{x} 240L{x - 60} 300', '#A85572', 3) for x in range(-190, 1300, 95)),
            rect(352, 16, 256, 232, '#7C5CBF', 28), rect(382, 46, 196, 190, '#D9F0FF', 18), line('M404 128L458 68M414 160L494 72', '#FFFFFF', 7, opacity=0.8),
            bulbs, lumi(480, 244, 138, 'happy', wear=('party_hat',)),
            lumi(190, 262, 84, 'idle', '#FFD9C4', look=3, wear=('cat_ears',)), lumi(284, 268, 70, 'happy', '#C9F0DA', wear=('explorer_hat',)),
            lumi(690, 268, 72, 'wow', '#E2D6FF', look=-3, wear=('bunny_ears',)), lumi(782, 262, 82, 'idle', '#FFF0B8', look=-3, wear=('headphones',)),
            sparkle(262, 120, 13), sparkle(700, 105, 11), sparkle(160, 150, 8)]


def ai():
    points = ((120, 80), (190, 130), (265, 70), (330, 150), (640, 62), (720, 130), (800, 76), (865, 160))
    links = line('M120 80L190 130L265 70L330 150M640 62L720 130L800 76L865 160', '#8F83E8', 2, opacity=0.7)
    return [sky('#12123A', '#4B2F7F'), stars(9, 30, 220), links, ''.join(circle(x, y, 9, '#5EE6E0') + circle(x, y, 17, '#5EE6E0', opacity=0.22) for x, y in points),
            hill(240, (0, -18, 12, -22, 4), '#2D2160'), hill(268, (6, -16, 2, -10, 8), '#221A4A'),
            ''.join(ellipse(480, 160, r, r * .34, 'none', stroke='#A99BFF', stroke_width=2.5, opacity=o) for r, o in ((130, 0.7), (175, 0.4), (222, 0.22))),
            lumi(480, 232, 144, 'idle', wear=('antenna',)), circle(352, 160, 9, '#FFD54A'), circle(655, 160, 13, '#FF8FA3'),
            sparkle(412, 62, 16, '#FFF6C9'), sparkle(560, 90, 11, '#FFF6C9')]


def guides():
    return [sky('#A9E4C9', '#E9FBE9'), hill(150, (20, -30, 5, -20, 25), '#7FCBA4'),
            ''.join(tree(x, 240, k, '#3C8C68', '#58AB83') for x, k in ((70, 1.2), (170, .9), (250, .7), (720, .75), (800, 1.05), (900, 1.25))),
            hill(222, (6, -10, 14, -8, 4), '#5FB287'),
            path('M390 300C420 270 520 262 500 244C486 230 520 224 540 222L560 222C540 232 530 236 552 250C590 272 540 284 580 300Z', '#F2DFA8'),
            hill(284, (-4, 8, 12, 6, -6), '#4A9A72').replace('<path ', '<path opacity="0.55" ', 1),
            line('M628 262L628 150', '#7A4A33', 10), path('M628 158L694 158L710 172L694 186L628 186Z', '#C99A6B'), path('M628 196L572 196L556 208L572 220L628 220Z', '#E0B684'),
            rect(642, 168, 40, 6, '#7A4A33', 3), rect(580, 205, 34, 6, '#7A4A33', 3),
            lumi(425, 262, 134, 'wow', look=4, wear=('explorer_hat',)),
            ''.join(flower(x, y, c) for x, y, c in ((300, 288, '#FF8FA3'), (338, 296, '#FFFFFF'), (690, 290, '#C39BFF'), (110, 290, '#FFD54A'))),
            plant(20, 300, 1.5, '#2F7D5B'), plant(945, 300, 1.4, '#2F7D5B'), sparkle(500, 130, 11, '#FFFFFF')]


def about():
    return [sky('#FFB88C', '#FFE9C9'), confetti(11, 60), rect(0, 240, W, 60, '#E8896B'), rect(0, 240, W, 8, '#F5A585'),
            line('M-240 40Q-120 70 0 20Q240 80 480 22Q720 80 960 20Q1080 70 1200 40', '#8A4B5C', 3),
            ''.join(path(f'M{x} {y}L{x + 26} {y}L{x + 13} {y + 30}Z', c) for x, y, c in
                    ((80, 36, '#FF6F91'), (170, 47, '#6FB4FF'), (260, 47, '#FFD54A'), (360, 34, '#5EE6A8'), (570, 36, '#C39BFF'), (670, 48, '#FF6F91'), (770, 46, '#6FB4FF'), (860, 32, '#5EE6A8'))),
            lumi(400, 242, 140, 'happy', wear=('party_hat',)),
            rect(520, 176, 120, 64, '#FFF0F4', 12), path('M520 188Q530 206 545 190Q560 212 575 190Q590 208 605 190Q620 210 640 188L640 182Q640 176 628 176L532 176Q520 176 520 182Z', '#FF6F91'),
            rect(576, 148, 8, 28, '#6FB4FF', 3), path('M580 128Q592 142 580 148Q568 142 580 128Z', '#FFB300'), ellipse(580, 241, 78, 7, '#C96A52'),
            lumi(262, 262, 76, 'happy', '#C9F0DA'), lumi(722, 260, 82, 'wow', '#CFE2FF', look=-3),
            ''.join(path(f'M{x} {y}C{x - 22} {y - 18} {x - 12} {y - 38} {x} {y - 22}C{x + 12} {y - 38} {x + 22} {y - 18} {x} {y}Z', '#FF5D73') for x, y in ((190, 140), (780, 130), (490, 110))),
            sparkle(325, 105, 12), sparkle(650, 120, 10)]


SCENES = {'home': home, 'study': deadlines, 'ask': ask, 'plan': reminders, 'launch': workspaces, 'agents': agents,
          'files': files, 'capture': capture, 'voice': voice, 'meetings': meetings, 'saved': saved, 'calculate': calculate, 'mail': mail,
          'general': general, 'lumi': lumi_page, 'ai': ai, 'guides': guides, 'about': about}

if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    for name, scene in SCENES.items():
        svg = tag('svg', ''.join(scene()), xmlns='http://www.w3.org/2000/svg', viewBox=f'{-SIDE} 0 {W + 2 * SIDE} {H}',
                  width=W + 2 * SIDE, height=H)
        (OUT / f'{name}.svg').write_text(svg + '\n', encoding='utf-8')
    print(f'{len(SCENES)} scenes in {OUT}')
