"""도트 양과 배경을 그려 assets/pixel에 넣는다. 한 칸이 1픽셀이고, 쓸 때 키운다.

py scripts/pixel.py   (Pillow, numpy 필요)
"""
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

OUT = Path(__file__).parent.parent / 'assets' / 'pixel'


def rgb(code):
    return tuple(int(code[i:i + 2], 16) for i in (1, 3, 5))


# ---- 양: 17x11칸, 오른쪽을 본다. 그림자는 배경색에 따라 달라서 넣지 않는다 ----

INK = {'W': '#f4f4f0', 'w': '#d6d6d0', 'F': '#e0a98c', 'f': '#c48a6e', 'E': '#111111'}
LEG_NEAR, LEG_FAR = '#8a6a58', '#6c5042'
BODY = '''
....WWWW.WWW....
..WWWWWWWWWWWFF.
.WWWWWWWWWWffFFF
wWWWWWWWWWWWFFEF
wWWWWWWWWWWWFFFF
.WWWWWWWWWWWWFF.
.wWWWWWWWWWWW...
..wwwwwwwwww....'''.strip('\n').split('\n')

# 걷기 네 컷. 한 컷에 한 칸 나아가므로 디딘 발은 그만큼 뒤로 밀어 땅에 붙여 둔다. (옆으로 몇 칸, 들었는지)
STEP = [(1, False), (0, False), (-1, False), (0, True)]


def sheep(step=None, blink=False, nod=False):
    im = Image.new('RGBA', (17, 11))

    def leg(x, move, color):
        dx, up = move
        for y in (8,) if up else (8, 9):
            im.putpixel((x + dx, y), (*rgb(color), 255))

    if step is None:
        a = b = (0, False)
        far = (5, 11)
    else:
        a, b = STEP[step], STEP[(step + 2) % 4]
        far = (4, 10)
    leg(far[0], b, LEG_FAR)
    leg(far[1], a, LEG_FAR)
    leg(3, a, LEG_NEAR)
    leg(9, b, LEG_NEAR)

    head = []
    for y, row in enumerate(BODY):
        for x, c in enumerate(row):
            if c == '.':
                continue
            if c in 'FfE':
                head.append((x, y, c))
                if x > 12:
                    continue
                c = 'W'  # 고개를 숙이면 드러나는 털
            im.putpixel((x, y), (*rgb(INK[c]), 255))
    for x, y, c in head:
        im.putpixel((x, y + nod), (*rgb(INK['f' if blink and c == 'E' else c]), 255))
    return im


FRAMES = {
    'stand': sheep(),
    'blink': sheep(blink=True),
    'nod': sheep(nod=True),
    **{f'walk{i + 1}': sheep(step=i) for i in range(4)},
}

# ---- 배경: 120x44칸 ----

W, H, HORIZON = 120, 44, 21
DAY = dict(
    sky='#a9d3e6', cloud='#e3f0f4', sun='#f6e08a', hill_far='#9cc48a', hill='#86b56f',
    grass='#77a85c', grass_dark='#69984f', grass_light='#8aba6c', flower='#f0e6c0',
    wood='#a87b52', wood_dark='#86603f', barn='#b5574a', barn_dark='#964539', roof='#6b4a45',
    door='#e8dccb', hay='#dcb85a', hay_dark='#bf9a44', tree='#5c8a4c', tree_dark='#4d773f',
    water='#7fb6cf', water_light='#a5cfe0', far_wool='#f4f4f0', far_face='#4a4448',
)
NIGHT = dict(
    sky='#141c2e', cloud='#232e45', sun='#e9e6cf', hill_far='#1f3338', hill='#22392f',
    grass='#274231', grass_dark='#203829', grass_light='#30503b', flower='#8c8a78',
    wood='#5d4a40', wood_dark='#483931', barn='#5e3438', barn_dark='#4c2a2f', roof='#33282f',
    door='#e6bf62', hay='#7d6c42', hay_dark='#665836', tree='#1d3328', tree_dark='#182b22',
    water='#2a4560', water_light='#48678a', far_wool='#a8acb0', far_face='#1c1a20',
)
MOON = ('.XXX..', '...XX.', '....XX', '....XX', '...XX.', '.XXX..')
STARS = ((8, 4), (21, 9), (37, 3), (52, 8), (66, 4), (80, 10), (93, 3), (112, 12))


class Place:
    def __init__(self, night):
        self.night = night
        self.colors = NIGHT if night else DAY
        self.im = Image.new('RGB', (W, H), rgb(self.colors['sky']))
        self.draw = ImageDraw.Draw(self.im)

    def box(self, x, y, w, h, color):
        self.draw.rectangle((x, y, x + w - 1, y + h - 1), fill=rgb(self.colors[color]))

    def sky(self, x, y):
        if not self.night:
            self.box(x, y, 5, 5, 'sun')
            return
        for j, row in enumerate(MOON):
            for i, c in enumerate(row):
                if c == 'X':
                    self.box(x + i, y + j, 1, 1, 'sun')
        for sx, sy in STARS:
            self.box(sx, sy, 1, 1, 'flower')

    def cloud(self, x, y, w=9):
        self.box(x, y + 1, w, 2, 'cloud')
        self.box(x + 2, y, w - 5, 1, 'cloud')

    def hill(self, top, color):
        for x in range(W):
            y = round(top(x))
            self.box(x, y, 1, H - y, color)

    def ground(self, seed, tufts=26, flowers=5, top=HORIZON):
        self.box(0, top, W, H - top, 'grass')
        r = np.random.default_rng(seed)
        for i in range(tufts):
            x, y = int(r.integers(1, W - 3)), int(r.integers(top + 2, H - 1))
            self.box(x, y, int(r.integers(1, 4)), 1, 'grass_dark' if i % 3 else 'grass_light')
        for _ in range(flowers):
            self.box(int(r.integers(2, W - 2)), int(r.integers(top + 4, H - 2)), 1, 1, 'flower')

    def fence(self, left, right, y):
        self.box(left, y + 1, right - left, 1, 'wood')
        self.box(left, y + 3, right - left, 1, 'wood_dark')
        for x in (*range(left, right, 9), right - 1):
            self.box(x, y, 1, 5, 'wood')

    def tree(self, x, y):
        self.box(x + 3, y + 7, 2, 4, 'wood_dark')
        self.box(x + 1, y, 6, 7, 'tree')
        self.box(x, y + 2, 8, 4, 'tree')
        self.box(x, y + 5, 8, 1, 'tree_dark')
        self.box(x + 1, y + 6, 6, 1, 'tree_dark')

    def barn(self, x, y):
        self.box(x, y + 6, 18, 10, 'barn')
        self.box(x, y + 15, 18, 1, 'barn_dark')
        for i in range(6):
            self.box(x + 5 - i, y + i, 8 + i * 2, 1, 'roof')
        self.box(x + 6, y + 10, 6, 6, 'door')
        self.box(x + 8, y + 7, 2, 2, 'door')

    def hay(self, x, y):
        self.box(x, y, 6, 4, 'hay')
        self.box(x, y + 2, 6, 1, 'hay_dark')

    def far_sheep(self, x, y):
        self.box(x, y, 4, 2, 'far_wool')
        for dx, dy in ((4, 0), (0, 2), (3, 2)):
            self.box(x + dx, y + dy, 1, 1, 'far_face')


def field(p):
    p.sky(102, 4)
    p.cloud(18, 5)
    p.cloud(62, 8, 11)
    p.hill(lambda x: HORIZON - 3 + 2 * math.sin(x / 17 + 1), 'hill_far')
    p.ground(1, 34, 8)


def ranch(p):
    p.sky(104, 3)
    p.cloud(44, 5)
    p.cloud(74, 9, 8)
    p.hill(lambda x: HORIZON - 3 + 2 * math.sin(x / 21), 'hill_far')
    p.ground(2)
    p.barn(8, 8)
    p.fence(30, W, 20)
    p.hay(29, 23)


def hill(p):
    p.sky(16, 4)
    p.cloud(40, 4, 11)
    p.hill(lambda x: 15 + 4 * math.sin(x / 15 + 2), 'hill_far')
    p.hill(lambda x: 20 + 3 * math.sin(x / 19 + .4), 'hill')
    p.far_sheep(38, 22)
    p.far_sheep(49, 20)
    p.tree(92, 9)
    p.ground(3, 24, 5, 27)


def pond(p):
    p.sky(100, 4)
    p.cloud(26, 6)
    p.cloud(70, 4, 8)
    p.hill(lambda x: HORIZON - 2 + 1.6 * math.sin(x / 13), 'hill_far')
    p.ground(4, 24, 6)
    p.tree(6, 12)
    p.tree(15, 14)
    p.box(74, 25, 30, 1, 'water')
    p.box(71, 26, 37, 4, 'water')
    p.box(75, 30, 28, 1, 'water')
    p.box(78, 27, 7, 1, 'water_light')
    p.box(92, 28, 5, 1, 'water_light')
    p.fence(24, 58, 20)


def background(place, night):
    p = Place(night)
    place(p)
    return p.im


if __name__ == '__main__':
    (OUT / 'sheep').mkdir(parents=True, exist_ok=True)
    (OUT / 'background').mkdir(exist_ok=True)
    for name, im in FRAMES.items():
        im.save(OUT / 'sheep' / f'{name}.png', optimize=True)
    for place in (field, ranch, hill, pond):
        for night in (False, True):
            time = 'night' if night else 'day'
            background(place, night).save(OUT / 'background' / f'{place.__name__}_{time}.png', optimize=True)
