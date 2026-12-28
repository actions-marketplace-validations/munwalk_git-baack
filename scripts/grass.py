"""잔디밭 그림을 만들어 assets/grass에 넣는다. 양의 자세와 색은 pixel.py에서 가져온다. 한 칸이 1픽셀이고, 쓸 때 키운다.

py scripts/grass.py   (Pillow, numpy 필요)
"""
import json
import math
import shutil
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

import pixel as P

OUT = Path(__file__).parent.parent / 'assets' / 'grass'

# ---- 잔디밭: 26주 x 7일. 한 날이 5x5칸이고 사이가 1칸이다 ----

WEEKS, PITCH = 26, 6
LEFT, TOP, RIDGE = 17, 34, 10
W, H = LEFT + WEEKS * PITCH + 8, TOP + 7 * PITCH + 5
SLOTS = [(141 + i * 9, 20) for i in range(4)]  # 양털을 놓는 자리

DAY = dict(
    sky='#a9d3e6', cloud='#e3f0f4', sun='#f6e08a', far='#9cc48a', near='#7dae66', near2='#8aba6c',
    ground='#b5cf8c', dot='#a7c47e', empty='#abc882', tuft='#98b96e', stub='#d3cd97', stub2='#a9ab6b',
    flower='#fbf6dc', stone='#c3c6bd', slot='#699a54', shade='#93b06b',
    grass=['#7db85f', '#4c9443', '#276b31'], light=['#9dd07e', '#69b15a', '#3f8a45'],
    wool='#f8f8f4', wool2='#d6d6d0', dust='#e4e0b8',
)
NIGHT = dict(
    sky='#141c2e', cloud='#232e45', sun='#e9e6cf', far='#1f3338', near='#22392f', near2='#2b4639',
    ground='#364d3c', dot='#3e5744', empty='#3b5341', tuft='#47614c', stub='#575a42', stub2='#74765a',
    flower='#a5a48c', stone='#55605a', slot='#182a22', shade='#2a3d30',
    grass=['#3f8a4a', '#4db258', '#74dd78'], light=['#55a35f', '#70cd78', '#a2f2a2'],
    wool='#e6e6e4', wool2='#b4b4b2', dust='#6d7058',
)


class Canvas:
    def __init__(self, width, height, colors, color=None):
        self.im = Image.new('RGBA', (width, height), (*P.rgb(colors[color]), 255) if color else (0, 0, 0, 0))
        self.draw, self.colors = ImageDraw.Draw(self.im), colors

    def box(self, x, y, w, h, color):
        if w > 0 and h > 0:
            self.draw.rectangle((x, y, x + w - 1, y + h - 1), fill=(*P.rgb(self.colors.get(color, color)), 255))


def background(colors, night):
    c = Canvas(W, H, colors, 'sky')
    r = np.random.default_rng(5)
    at = lambda a, b: int(r.integers(a, b))
    if night:
        for y, row in enumerate(P.MOON):
            for x, on in enumerate(row):
                if on == 'X':
                    c.box(166 + x, 1 + y, 1, 1, 'sun')
        for _ in range(15):
            c.box(at(2, W), at(0, 6), 1, 1, '#8c8a78')
    else:
        c.box(166, 2, 5, 5, 'sun')
    for x, y in ((24, 2), (104, 1)):
        c.box(x, y + 1, 11, 2, 'cloud')
        c.box(x + 3, y, 5, 1, 'cloud')
    for x in range(W):
        c.box(x, round(RIDGE - 2 + 1.7 * math.sin(x / 19 + 1)), 1, 20, 'far')
    edge = TOP - 6
    c.box(0, RIDGE, W, edge - RIDGE, 'near')
    c.box(0, edge, W, H, 'ground')
    for _ in range(30):
        c.box(at(0, W), at(RIDGE + 2, edge - 2), 2, 1, 'near2')
    for x in range(W):
        if x // 2 % 3:
            c.box(x, edge, 1, 1, 'near')
    for x, y in SLOTS:
        c.box(x, y + 1, 6, 5, 'slot')
    for _ in range(46):
        c.box(at(0, W), at(TOP - 3, H), at(1, 3), 1, 'dot')
    for week in range(WEEKS):
        for day in range(7):
            x, y = LEFT + week * PITCH, TOP + day * PITCH
            c.box(x, y, 5, 5, 'empty')
            kind, a, b = at(0, 24), at(0, 3), at(1, 4)
            if kind < 9:
                c.box(x + a, y + b, 1, 1, 'tuft')
                c.box(x + a + 1, y + b - 1, 1, 2, 'tuft')
            elif kind == 10:
                c.box(x + a + 1, y + b, 1, 1, 'flower')
            elif kind == 11:
                c.box(x + a, y + b, 2, 1, 'stone')
    return c.im.convert('RGB')


# ---- 양: 털이 자란 정도 세 가지를 아래로 쌓는다. 자세 순서는 pixel과 같아서 옷도 같은 자리에 맞는다 ----


def coat(im, size):
    """0이면 한 겹 깎고, 2면 한 겹 더 자란다"""
    out = [row[:] for row in im]
    clear = lambda x, y: x < 0 or y < 0 or im[y][x] == '.'
    wool = lambda x, y: x < P.CELL_W and y < P.CELL_H and im[y][x] == 'W'
    for y in range(P.CELL_H):
        for x in range(P.CELL_W):
            if size == 0 and im[y][x] == 'W' and (clear(x, y - 1) or clear(x - 1, y)):
                out[y][x] = '.'
            if size == 2 and y < 12 and im[y][x] == '.' and (wool(x + 1, y) or wool(x, y + 1)):
                out[y][x] = 'W'
    return out


# ---- 새 양이 올 때 쓰는 물건. 이름마다 [너비, 높이, 컷 수] ----


def canopy(c, x, y, width, height, only_top=True):
    for i in range(width):
        e = abs(i - (width - 1) / 2) / (width / 2)
        if only_top:
            t = round(height * (1 - math.sqrt(max(0, 1 - e * e))))
            c.box(x + i, y + t, 1, max(1, height - t), ('#d9695f', '#f4efe2')[i * 5 // width % 2])
        else:
            t = round(height * math.sqrt(max(0, 1 - e * e)))
            c.box(x + i, y - t, 1, t, ('#d9695f', '#f4efe2')[i * 5 // width % 2])


def props(colors):
    def cuts(width, height, count, paint):
        out = []
        for i in range(count):
            c = Canvas(width, height, colors)
            paint(c, i)
            out.append(c.im)
        return out

    def ball(c, _):
        for x, y, w, h, k in ((1, 0, 4, 5, 'wool'), (0, 1, 6, 3, 'wool'), (1, 4, 4, 1, 'wool2'), (4, 2, 1, 1, 'wool2'), (2, 1, 1, 1, 'wool2')):
            c.box(x, y, w, h, k)

    def blob(c, i):  # 양털 네 뭉치가 뭉쳐서 점점 커진다. 맨 아랫줄은 그림자
        r = min(7.4, 3 + 4.4 * i / 9)
        middle = 19 - round(r)
        c.box(2, 19, 15, 1, 'shade')
        for y in range(-9, 10):
            for x in range(-9, 10):
                if x * x + y * y <= r * r + 1:
                    c.box(9 + x, middle + y, 1, 1, 'wool2' if y > r - 2 or (x * 3 + y * 5) % 11 == 0 else 'wool')

    def fluff(c, i):
        q = i / 9
        for x, y in ((-9, -5), (9, -6), (-11, 1), (11, 0), (-4, -10), (5, -10)):
            c.box(round(12 + x * q), round(11 + y * q + 4 * q * q), 2, 1, 'wool')

    def ufo(c, i):
        rows = ['.......CCCCC.......', '......CcCCCCC......', '.....CcCCCCCCC.....', '..SSSSSSSSSSSSSSS..',
                'SSSLSSSLSSSLSSSLSSS', '..sssssssssssssss..', '......sssssss......']
        ink = {'C': '#bfe4ea', 'c': '#f2fbfc', 'S': '#a9adb8', 's': '#7f8390'}
        for y, row in enumerate(rows):
            for x, k in enumerate(row):
                if k != '.':
                    c.box(x, y, 1, 1, ink.get(k) or ('#f3d25b' if (x // 4 + i) % 2 else '#e07a5f'))

    def crate(c, i):  # 0 닫힘, 1 열림, 2-6 접히며 사라짐
        sunk = max(0, i - 1) * 2
        y, h = sunk, 13 - sunk
        c.box(5, y, 19, h, '#c99a63')
        c.box(5, y + h - 1, 19, 1, '#a67a48')
        c.box(13, y, 3, h, '#e8d3a6')
        if h > 8:
            for j, row in enumerate(('w.w', 'www', '.w.')):
                for x, k in enumerate(row):
                    if k == 'w':
                        c.box(8 + x, y + 6 + j, 1, 1, '#7d5a34')
        if i == 0:
            c.box(5, y, 19, 2, '#d8ac77')
            c.box(13, y, 3, 2, '#e8d3a6')
        elif h > 8:
            for x, w, down in ((1, 4, 0), (0, 3, 1), (24, 4, 0), (26, 3, 1)):
                c.box(x, y + down, w, 1, '#b58752')

    def puff(c, i):
        for x in (6 - i, 28 + i):
            c.box(x, 0, 2, 1, 'dust')

    def chute(c, i):  # 0 펴진 낙하산, 1-9 내려앉음, 10-17 양을 덮었다가 흘러내림
        if i < 10:
            f = max(0, i - 1)
            width = 23 + min(8, f)
            canopy(c, 16 - width // 2, round(f * 1.9), width, max(2, 8 - f // 2))
            if i == 0:
                for j in range(9):
                    c.box(6 + round(j * .7), 8 + j, 1, 1, '#8a7f70')
                    c.box(26 - round(j * .7), 8 + j, 1, 1, '#8a7f70')
        else:
            canopy(c, 1, 30, 31, 11 - (i - 10) * 1.4, only_top=False)

    return dict(
        ball=cuts(6, 5, 1, ball), blob=cuts(19, 20, 10, blob), fluff=cuts(26, 17, 9, fluff), ufo=cuts(19, 7, 2, ufo),
        crate=cuts(29, 13, 7, crate), puff=cuts(36, 1, 6, puff), chute=cuts(33, 30, 18, chute),
        shade=cuts(15, 1, 8, lambda c, i: c.box(7 - i, 0, 1 + 2 * i, 1, 'shade')),
    )


if __name__ == '__main__':
    shutil.rmtree(OUT, ignore_errors=True)

    def save(im, path):
        path = OUT / f'{path}.png'
        path.parent.mkdir(parents=True, exist_ok=True)
        if im.mode == 'RGBA':  # 색이 몇 가지뿐이라 색표를 쓰면 절반으로 준다
            colors = sorted({*im.getdata(), (0, 0, 0, 0)}, key=lambda c: (c[3], c))
            index = {c: i for i, c in enumerate(colors)}
            small = Image.new('P', im.size)
            small.putpalette([v for c in colors for v in c[:3]])
            small.putdata([index[c] for c in im.getdata()])
            small.save(path, optimize=True, transparency=0)
        else:
            im.quantize(64, dither=Image.Dither.NONE).save(path, optimize=True)

    for shape in P.BODY:
        _, states = P.looks(shape)
        for wool in P.WOOL:
            for state in ('fluffy', 'dusty', 'dirty'):
                rows = [P.strip([P.color_in(coat(im, size), P.inks(wool, state)) for im in states[state].values()]) for size in range(3)]
                save(P.stack(rows), f'sheep/{shape}_{wool}/{state}')
    sizes = {}
    for time, colors in (('day', DAY), ('night', NIGHT)):
        save(background(colors, time == 'night'), f'background_{time}')
        for name, cuts in props(colors).items():
            sizes[name] = [*cuts[0].size, len(cuts)]
            save(P.strip(cuts), f'props/{name}_{time}')
    ink = {time: {k: colors[k] for k in ('stub', 'stub2', 'grass', 'light')} for time, colors in (('day', DAY), ('night', NIGHT))}
    layout = dict(
        width=W, height=H, weeks=WEEKS, pitch=PITCH, left=LEFT, top=TOP, foot=P.FOOT, slots=SLOTS,
        cell=[P.CELL_W, P.CELL_H], gap=P.GAP, props=sizes, ink=ink,
    )
    (OUT / 'layout.json').write_text(json.dumps(layout, indent=1) + '\n', encoding='utf-8', newline='\n')
