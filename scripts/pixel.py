"""도트 양과 배경, 움직임을 만들어 assets/pixel에 넣는다. 한 칸이 1픽셀이고, 쓸 때 키운다.

py scripts/pixel.py   (Pillow, numpy 필요)
"""
import json
import math
import shutil
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

OUT = Path(__file__).parent.parent / 'assets' / 'pixel'


def rgb(code):
    return tuple(int(code[i:i + 2], 16) for i in (1, 3, 5))


# ---- 양: 세 모양 x 다섯 색. 모두 오른쪽을 본다. 확률은 src/flock.ts에 있다 ----
# 글자로 그린 다음 색을 입힌다
# W 털, w 털 그늘, F 얼굴, f 귀, E 눈, n 앞쪽 다리, k 뒤쪽 다리, g 물고 있는 풀
# c 먼지 뭉치, z 먼지 뭉치 그늘, m 진흙, l 나뭇잎, S 맨살, s 맨살 그늘

CELL_W, CELL_H = 17, 18
FOOT = 16  # 칸 안에서 발이 닿는 줄


def rows(text):
    return [row.ljust(CELL_W, '.') for row in text.strip('\n').split('\n')]


BODY = {
    'lump': rows('''
....WWWW.WWW....
..WWWWWWWWWWWFF.
.WWWWWWWWWWffFFF
wWWWWWWWWWWWFFEF
wWWWWWWWWWWWFFFF
.WWWWWWWWWWWWFF.
.wWWWWWWWWWWW...
..wwwwwwwwww....'''),
    'loaf': rows('''
.WWWWWWWWWWWW....
.WWWWWWWWWWWffFFF
.WWWWWWWWWWWffFEF
wWWWWWWWWWWWWFFFF
wWWWWWWWWWWWWFFFF
.WWWWWWWWWWWW....
.WWWWWWWWWWWW....
.wwwwwwwwwwww....'''),
    'noodle': rows('''
...........WWW...
..........WffFFF.
..........WffFEFF
..........WWFFFFF
..WWWW.WWWWWW....
.WWWWWWWWWWWW....
wWWWWWWWWWWWW....
wWWWWWWWWWWWW....
.WWWWWWWWWWW.....
..wwwwwwwww......'''),
}
# 목이 긴 noodle은 고개만 내릴 수 없어서 따로 그린다
NOODLE_LOOK = rows('''
.
.
.
.
..WWWW.WWWWW.....
.WWWWWWWWWWWWWW..
wWWWWWWWWWWWffFFF
wWWWWWWWWWWWffFEF
.WWWWWWWWWWWWFFFF
..wwwwwwwww......''')
NOODLE_EAT = rows('''
.
.
.
.
..WWWW.WWWWW.....
.WWWWWWWWWWWWW...
wWWWWWWWWWWWWWW..
wWWWWWWWWWWWWWWW.
.WWWWWWWWWWWffFFF
..wwwwwwwww.ffFEF
.............FFFF''')
NOODLE_BACK = rows('''
..wwwwwwwww......
.WWWWWWWWWWW.....
wWWWWWWWWWWWW....
wWWWWWWWWWWWWFFFF
.WWWWWWWWWWWffFEF
..WWWW.WWWWWffFFF''')

#          털, 털 그늘, 얼굴, 귀, 눈, 앞쪽 다리, 뒤쪽 다리
WOOL = {
    'milky': ('#f4f4f0', '#d6d6d0', '#e0a98c', '#c48a6e', '#111111', '#8a6a58', '#6c5042'),
    'smudgy': ('#f4f4f0', '#d6d6d0', '#4b454b', '#6f6870', '#f4f4f0', '#4b454b', '#353035'),
    'toasty': ('#a87a58', '#8a6144', '#ead0b0', '#c9a983', '#111111', '#6b4a38', '#523627'),
    'dusty': ('#a3a6ab', '#868990', '#57565f', '#777681', '#f4f4f0', '#57565f', '#414048'),
    'inky': ('#4a464f', '#38343d', '#cf9b80', '#a8775f', '#111111', '#33303a', '#252229'),
}
GRASS = '#4d773f'

# 걷기 네 컷. 한 컷에 한 칸 나아가므로 디딘 발은 그만큼 뒤로 밀어 땅에 붙여 둔다. (옆으로 몇 칸, 들었는지)
STEP = [(1, False), (0, False), (-1, False), (0, True)]


BALL = {'lump': 5.4, 'loaf': 4.6, 'noodle': 5.0}  # 공처럼 만 몸의 반지름


class Sheep:
    def __init__(self, shape):
        self.shape, self.body = shape, BODY[shape]
        self.noodle = shape == 'noodle'
        self.top = FOOT - len(self.body) - 1  # 서 있을 때 몸이 시작하는 줄
        self.legs = (5, 10 if self.noodle else 11, 3, 8 if self.noodle else 9)  # 뒤쪽 둘, 앞쪽 둘

    def cell(self):
        return [['.'] * CELL_W for _ in range(CELL_H)]

    def dot(self, im, x, y, part):
        im[y][x] = part

    def paint(self, im, body, top, blink=False):
        for y, row in enumerate(body):
            for x, c in enumerate(row):
                if c != '.':
                    self.dot(im, x, top + y, 'f' if blink and c == 'E' else c)

    def stand(self, blink=False, step=None, legs=None):
        im = self.cell()
        if step is None:
            a = b = (0, False)
            far_a, far_b, near_a, near_b = legs or self.legs
        else:
            a, b = STEP[step], STEP[(step + 2) % 4]
            far_a, far_b, near_a, near_b = self.legs
            far_a, far_b = far_a - 1, far_b - 1
        for x, (dx, up), part in (
            (far_a, b, 'k'), (far_b, a, 'k'), (near_a, a, 'n'), (near_b, b, 'n'),
        ):
            for y in (FOOT - 1,) if up else (FOOT - 1, FOOT):
                self.dot(im, x + dx, y, part)
        self.paint(im, self.body, self.top, blink)
        return im

    def bend(self, down, blink=False):
        """고개를 down칸 내린다"""
        im = self.cell()
        for x, part in zip(self.legs, 'kknn'):
            for y in (FOOT - 1, FOOT):
                self.dot(im, x, y, part)
        if self.noodle:
            self.paint(im, NOODLE_LOOK if down == 2 else NOODLE_EAT, self.top, blink)
            return im
        head = [''.join(c if c in 'FfE' else '.' for c in row) for row in self.body]
        # 고개를 내리면 드러나는 털
        wool = [''.join(('W' if x <= 12 else '.') if c in 'FfE' else c for x, c in enumerate(row)) for row in self.body]
        self.paint(im, wool, self.top)
        self.paint(im, head, self.top + down, blink)
        return im

    def chew(self, long):
        im = self.stand()
        y = self.top + {'lump': 6, 'loaf': 5, 'noodle': 4}[self.shape]
        for x in (15, 16) if long else (15,):
            self.dot(im, x, y, 'g')
        return im

    def lie(self, blink=False):
        im = self.cell()
        self.paint(im, self.body, self.top + 2, blink)
        for x in (4, 5, 8, 9, 10) if self.noodle else (4, 5, 10, 11, 12):
            self.dot(im, x, FOOT + 1, 'n')
        return im

    def back(self, kick=False, blink=False):
        """뒤집혀 누웠다"""
        im = self.cell()
        body = NOODLE_BACK if self.noodle else self.body[::-1]
        top = FOOT + 1 - len(body)
        for x, part in zip(self.legs, 'kknn'):
            self.dot(im, x + (kick and part == 'n'), top - 2, part)
            self.dot(im, x, top - 1, part)
        self.paint(im, body, top, blink)
        return im

    def ball(self, turn):
        """왼쪽으로 구르는 동그랗게 만 몸. turn마다 45도"""
        c, s = around(turn)
        r = BALL[self.shape]
        square = self.shape == 'loaf'
        dots = {}
        for y in range(-8, 9):
            for x in range(-8, 9):
                u, v = x * c - y * s, x * s + y * c  # 돌기 전 자리
                if max(abs(u), abs(v)) <= r if square else u * u + v * v <= r * r + 1:
                    dots[x, y] = 'W'
                if r < v <= r + 1.3 and (abs(u - 2.2) < .75 or abs(u + 1.8) < .75):
                    dots[x, y] = 'n'
                fu, fv = u + r - (.6 if square else .8), v - 1
                if abs(fu) <= 1.9 and abs(fv) <= 1.9 if square else fu * fu + fv * fv <= 4.6:
                    dots[x, y] = 'F'
        for u, v, part in ((-r + .6, 1, 'E'), (-r + 3, 0, 'f')):
            dots[round(u * c + v * s), round(-u * s + v * c)] = part
        low = max(y for (_, y), part in dots.items() if part == 'W')
        im = self.cell()
        for (x, y), part in dots.items():
            if part == 'W' and y > 1 and (x, y + 1) not in dots:
                part = 'w'
            if y + FOOT - low < CELL_H:
                self.dot(im, x + 8, y + FOOT - low, part)
        return im

    def poses(self):
        together = (6, 9, 5, 8)  # 건초 위에서는 다리를 모은다
        return {
            'stand': self.stand(), 'blink': self.stand(blink=True),
            **{f'walk{i}': self.stand(step=i) for i in range(4)},
            'look': self.bend(2), 'look_blink': self.bend(2, blink=True), 'eat': self.bend(4),
            'chew_long': self.chew(True), 'chew': self.chew(False),
            'lie': self.lie(), 'lie_blink': self.lie(blink=True),
            'back': self.back(), 'back_kick': self.back(kick=True), 'back_blink': self.back(blink=True),
            'perch': self.stand(legs=together), 'perch_blink': self.stand(blink=True, legs=together),
            **{f'ball{i}': self.ball(i) for i in range(8)},
        }


# ---- 상태: 뽀송, 먼지, 꼬질, 털 깎음, 삐짐. 때는 src/sheep.ts가 정한다 ----

STATES = ('fluffy', 'dusty', 'dirty', 'shorn', 'sulky')


def around(turn):
    """45도씩 돈 몸의 cos, sin"""
    return (round(f(math.radians(45 * turn)), 4) for f in (math.cos, math.sin))


def spot(x, y, pose, shape):
    """칸 안의 자리를 서 있을 때의 (x, 등에서부터의 줄)로 바꾼다. 얼룩이 어떤 자세에서도 털에 붙어 있다"""
    noodle = shape == 'noodle'
    if pose.startswith('ball'):
        c, s = around(int(pose[4]))
        x, y = x - 8, y - (FOOT - 5)
        return round(x * c - y * s) + 6, round(x * s + y * c) + 4
    if pose.startswith('back'):
        return x, 7 - (y - (FOOT + 1 - (6 if noodle else 8)))
    return x, y - (FOOT - len(BODY[shape]) - 1) - 2 * noodle - 2 * pose.startswith('lie')


def cells(im, parts):
    return [(x, y) for y in range(CELL_H) for x in range(CELL_W) if im[y][x] in parts]


CLUMPS = {
    **dict.fromkeys(((2, 3), (3, 3), (2, 4), (7, 5), (8, 4), (7, 1), (8, 1), (9, 1), (7, 2)), 'c'),
    **dict.fromkeys(((3, 4), (8, 5), (8, 2)), 'z'),
}


def dusty(im, pose, shape):
    """먼지 뭉치가 붙었고, 하나는 뒤에 끌려다닌다"""
    out = [row[:] for row in im]
    wool = cells(im, 'Ww')
    for x, y in wool:
        out[y][x] = CLUMPS.get(spot(x, y, pose, shape), im[y][x])
    if not pose.startswith(('ball', 'back')):
        top = min(y for x, y in wool if x == 7) - 1
        out[top][7] = out[top][8] = 'c'
        for x, y, part in ((0, FOOT - 1, 'c'), (1, FOOT - 1, 'c'), (0, FOOT, 'z'), (1, FOOT, 'c')):
            if out[y][x] == '.':
                out[y][x] = part
    return out


MUD = {
    *((x, y) for x in range(CELL_W) for y in (6, 7)), *((x, 5) for x in (1, 2, 3, 5, 6, 7, 10, 11)),
    (1, 4), (2, 4), (6, 4), (7, 4), (10, 4), (4, 1), (5, 1), (4, 2), (8, 2), (9, 2),
}


def dirty(im, pose, shape, eye):
    """아래쪽부터 진흙투성이이고 머리에 나뭇잎이 얹혔다"""
    out = [row[:] for row in im]
    for x, y in cells(im, 'Ww'):
        if spot(x, y, pose, shape) in MUD:
            out[y][x] = 'm'
    if not pose.startswith(('ball', 'back')):
        x, y = eye
        out[y - 3][x - 2] = out[y - 3][x - 1] = out[y - 4][x - 1] = 'l'
    return out


def shorn(im, pose):
    """털을 한 겹 깎아 다리가 길어 보인다. 엉덩이에 덜 깎인 털이 남는다"""
    out = [row[:] for row in im]
    wool = set(cells(im, 'Ww'))
    ball, back, lying = (pose.startswith(name) for name in ('ball', 'back', 'lie'))
    for x, y in wool:
        out[y][x] = 'S'
    if ball:
        for x, y in wool:
            beside = ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1))
            if not all(0 <= a < CELL_W and 0 <= b < CELL_H and im[b][a] != '.' for a, b in beside):
                out[y][x] = '.'
        for x, y in cells(out, 'nk'):  # 몸에서 떨어진 발은 지운다
            near = (out[b][a] for a in range(max(0, x - 1), min(CELL_W, x + 2)) for b in range(y - 1, min(CELL_H, y + 2)))
            if not any(part in 'SF' for part in near):
                out[y][x] = '.'
        return [['.'] * CELL_W, *out[:-1]] if set(out[FOOT]) == {'.'} else out
    for x in {x for x, _ in wool}:
        ys = [y for a, y in wool if a == x]
        top, low = min(ys), max(ys)
        above = im[top - 1][x] if top else '.'
        if back:
            out[top][x] = above if above in 'nk' else '.'
        elif above == '.':
            out[top][x] = '.'
        if not lying and not back and low - top > 2:
            below = im[low + 1][x] if low + 1 < CELL_H else '.'
            if below in '.nk':
                out[low][x] = below
                low -= 1
        if out[low][x] == 'S' and low - top > 2:
            out[low][x] = 's'
    if not back:
        skin = cells(out, 'Ss')
        for x in (3, 4):
            ys = [y for a, y in skin if a == x]
            if ys and min(ys) > 0:
                out[min(ys) - 1][x] = 'W'
    return out


# 삐지면 등을 돌리고 앉는다. 엉덩이를 작게 그려서 돌아본 얼굴이 잘 보인다. (머리, 돌아본 머리, 몸)
SULKY = {
    'lump': (rows('''
......WWWWW
....ffWWWWWff
......WWWWW'''), rows('''
......WWWWWW
......WffFFFF
......WffFEFF
.......WFFFF'''), rows('''
.....WWWWWWW
....WWWWWWWWW
....WWWWWWWWW
....WWWWWWWWW
....WWWWWWWWW
....wWWWWWWWw
.....wwwwwww
.....nn...nn''')),
    'loaf': (rows('''
.....WWWWWWW
...ffWWWWWWWff
.....WWWWWWW'''), rows('''
.....WWWWWWW
.....WWffFFFF
.....WWffFEFF
.....WWWFFFFF'''), rows('''
...WWWWWWWWWWW
...WWWWWWWWWWW
...WWWWWWWWWWW
...WWWWWWWWWWW
...WWWWWWWWWWW
...WWWWWWWWWWW
...wwwwwwwwwww
....nn.....nn''')),
    'noodle': (rows('''
......WWWWW
....ffWWWWWff
......WWWWW'''), rows('''
......WWWWW
......WffFFFF
......WffFEFF
.......WWFFF'''), rows('''
.......WWW
.......WWW
.......WWW
......WWWWW
.....WWWWWWW
....WWWWWWWWW
....WWWWWWWWW
....WWWWWWWWW
....wWWWWWWWw
.....nn...nn''')),
}


def muddy_back(x, y, shape):
    if shape == 'noodle':
        return y >= 15 or y == 14 and x % 5 != 2 or y == 13 and x % 7 in (1, 4, 5)
    return y >= 14 or y == 13 and x not in (5, 10) or y == 12 and x in (4, 6, 9, 12) or y == 10 and x in (5, 6)


def sulky(shape):
    """등 돌리고 앉기, 꼬리 씰룩, 힐끔 돌아보기"""
    head, look, body = SULKY[shape]
    out = {}
    for pose in ('rear', 'rear_tail', 'rear_look'):
        im = [['.'] * CELL_W for _ in range(CELL_H)]
        top = FOOT + 1 - len(body)
        for start, part in ((top, body), (top - len(head), look if pose == 'rear_look' else head)):
            for y, row in enumerate(part, start):
                for x, c in enumerate(row):
                    if c != '.':
                        im[y][x] = c
        for x, y in cells(im, 'Ww'):
            if muddy_back(x, y, shape):
                im[y][x] = 'm'
        x, y = 9 if pose == 'rear_tail' else 8, 13 if shape == 'noodle' else 12
        im[y][x] = im[y + 1][x] = 'W'
        im[y + 1][x - 1] = im[y + 1][x + 1] = 'w'
        if shape != 'noodle':
            im[y + 2][x] = 'w'
        out[pose] = im
    return out


def looks(shape):
    """상태마다 모든 자세"""
    poses = Sheep(shape).poses()
    eyes = {pose: eye[0] for pose, im in poses.items() if (eye := cells(im, 'E'))}
    for pose in poses:  # 눈을 감아도 머리 자리는 같다
        eyes.setdefault(pose, eyes.get('stand' if pose == 'blink' else pose.removesuffix('_blink')))
    return eyes, {
        'fluffy': poses,
        'dusty': {pose: dusty(im, pose, shape) for pose, im in poses.items()},
        'dirty': {pose: dirty(im, pose, shape, eyes[pose]) for pose, im in poses.items()},
        'shorn': {pose: shorn(im, pose) for pose, im in poses.items()},
        'sulky': sulky(shape),
    }


def mix(a, b, t):
    return '#' + ''.join(f'{round(x * (1 - t) + y * t):02x}' for x, y in zip(rgb(a), rgb(b)))


SKIN = {'milky': '#edc6b4', 'smudgy': '#d8cbcb', 'toasty': '#dcb690', 'dusty': '#cfcbd0', 'inky': '#9b8b90'}
MUD_INK = {'milky': '#8a6840', 'smudgy': '#8a6840', 'toasty': '#5a3f28', 'dusty': '#6b5236', 'inky': '#8f7046'}
#           먼지 뭉치, 그늘. 털색에 묻히지 않는 색으로 골랐다
CLUMP_INK = {
    'milky': ('#aaa294', '#857c6e'), 'smudgy': ('#aaa294', '#857c6e'), 'toasty': ('#c6bfb1', '#9d9586'),
    'dusty': ('#7d705c', '#5f5444'), 'inky': ('#c6bfb1', '#9d9586'),
}


def inks(wool, state):
    ink = dict(zip('WwFfEnk', WOOL[wool]))
    if state in ('dirty', 'sulky'):
        ink['W'], ink['w'] = mix(ink['W'], '#a68a5c', .45), mix(ink['w'], '#8a6f48', .5)
        ink['n'], ink['k'] = mix(ink['n'], '#4a3826', .5), mix(ink['k'], '#4a3826', .5)
    skin, (clump, shade) = SKIN[wool], CLUMP_INK[wool]
    return ink | dict(g=GRASS, c=clump, z=shade, m=MUD_INK[wool], l='#4d8a3a', S=skin, s=mix(skin, '#7a4a3a', .22))


def color_in(im, ink):
    out = Image.new('RGBA', (len(im[0]), len(im)))
    for y, row in enumerate(im):
        for x, part in enumerate(row):
            if part != '.':
                out.putpixel((x, y), (*rgb(ink[part]), 255))
    return out


# ---- 옷: 모자와 양말. 색마다 한 줄씩 있다 ----
# 1 모자 테두리, 2 모자, 3 방울, 5-8 양말

COLORS = dict(green='#2f7d4f', mustard='#d9a02c', navy='#33528f', pink='#e07f9f', purple='#8463b5', sky='#5fabdf')


def hat(im, pose, shape, eye):
    out = [['.'] * CELL_W for _ in range(CELL_H)]

    def put(xs, y, part):
        for x in xs:
            if 0 <= x < CELL_W and 0 <= y < CELL_H:
                out[y][x] = part

    if pose.startswith('ball'):
        c, s = around(int(pose[4]))
        r = BALL[shape]
        for x, y in cells(im, 'WwFfESs'):
            a, b = x - 8, y - (FOOT - round(r))
            u, v = a * c - b * s, a * s + b * c
            if -r - 1 <= u <= -r + 4.2 and -4.9 <= v < -1.1:
                out[y][x] = '1' if v >= -2.2 else '2'
    elif pose.startswith('back'):  # 뒤집히면 모자가 벗겨져 배 위에 얹힌다
        top = min(y for _, y in cells(im, 'WwSs'))
        put((6, 7, 8), top - 1, '1')
        put((6, 7, 8), top - 2, '2')
        put((7,), top - 3, '3')
    elif pose.startswith('rear'):
        a, b = (5, 11) if shape == 'loaf' else (6, 10)
        top = min(y for _, y in cells(im, 'W'))
        put(range(a, b + 1), top, '1')
        put(range(a + 1, b), top - 1, '2')
        put(range(a + 1, b), top - 2, '2')
        put((8,), top - 3, '3')
    else:
        x, y = eye
        loaf = shape == 'loaf'
        put(range(x - 2 - loaf, x + 2), y - 2, '1')
        put(range(x - 2, x + 1), y - 3, '2')
        put(range(x - 1 - loaf, x + 1), y - 4, '2')
        put((x - 1,), y - 5, '3')
    return out


def socks(im, pose):
    out = [['.'] * CELL_W for _ in range(CELL_H)]
    legs = cells(im, 'nk')
    xs = sorted({x for x, _ in legs})
    for x, y in legs:
        ys = [b for a, b in legs if a == x]
        if pose.startswith('ball') or y == (min if pose.startswith('back') else max)(ys):
            out[y][x] = str(5 + xs.index(x) % 4)
    return out


def dye(im, color):
    """무지개색이면 모자는 비스듬한 줄무늬, 양말은 한 짝씩 다른 색"""
    white, rainbow = '#f4f4f0', list(COLORS.values())
    out = Image.new('RGBA', (CELL_W, CELL_H))
    for x, y in cells(im, '1235678'):
        part = im[y][x]
        stripe = rainbow[(x + y if part == '2' else int(part)) % 6]
        out.putpixel((x, y), (*rgb(white if part in '13' else COLORS.get(color, stripe)), 255))
    return out


# ---- 말풍선: 한 칸이 양의 도트보다 작다. 꼬리는 따로 그린다 ----

SAY = {
    'fluffy': 'Freshly committed!', 'dusty': "Where'd ewe go?", 'dirty': 'I need a commit...',
    'shorn': 'Fresh cut!', 'sulky': 'Git baa-ck to work!',
}
FONT = {  # 5줄짜리 글자를 한 줄로 이어 적었다
    'A': '010101111101101', 'B': '110101110101110', 'C': '011100100100011', 'D': '110101101101110',
    'E': '111100110100111', 'F': '111100110100100', 'G': '011100101101011', 'H': '101101111101101',
    'I': '111010010010111', 'K': '101101110101101', 'L': '100100100100111', 'M': '1000111011101011000110001',
    'N': '10011101101110011001', 'O': '010101101101010', 'R': '110101110101101', 'S': '011100010001110',
    'T': '111010010010010', 'U': '101101101101111', 'W': '1000110001101011010101010', 'Y': '101101010010010',
    '-': '000000111000000', "'": '11000', '!': '11101', '.': '00001', '?': '110001010000010', ' ': '0000000000',
}


def bubble(text):
    glyphs = [FONT[c] for c in text.upper()]
    width = sum(len(glyph) // 5 + 1 for glyph in glyphs) + 5
    im = Image.new('RGBA', (width, 9))
    draw = ImageDraw.Draw(im)
    draw.rectangle((1, 0, width - 2, 8), fill='#fff')
    draw.rectangle((0, 1, width - 1, 7), fill='#fff')
    x = 3
    for glyph in glyphs:
        w = len(glyph) // 5
        for i, on in enumerate(glyph):
            if on == '1':
                im.putpixel((x + i % w, 2 + i // w), (*rgb('#3c2618'), 255))
        x += w + 1
    return im


GAP = 2  # 칸 사이를 비워 둔다. 붙이면 그림을 줄였을 때 옆 칸이 실처럼 비친다


def strip(cells):
    """옆으로 늘어놓은 한 장"""
    w, h = cells[0].size
    im = Image.new('RGBA', ((w + GAP) * len(cells), h))
    for i, cell in enumerate(cells):
        im.paste(cell, (i * (w + GAP), 0))
    return im


def stack(strips):
    """아래로 쌓은 한 장"""
    w, h = strips[0].size
    im = Image.new('RGBA', (w, (h + GAP) * len(strips)))
    for i, row in enumerate(strips):
        im.paste(row, (0, i * (h + GAP)))
    return im


def silhouette(im, color):
    out = Image.new('RGBA', im.size)
    out.paste((*rgb(color), 255), (0, 0), im.getchannel('A'))
    return out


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


# ---- 연못의 물결과 물고기: 그림 안의 (70, 12)부터 30x18칸 ----

WATER_X, WATER_Y, WATER_W, WATER_H = 70, 12, 30, 18
FISH = ('#d9824a', '#8f5f48')
FISH_Y = (27, 22, 18, 15, 14, 15, 18, 22, 27)
WATER = ['none', 'face0', 'face1', *(f'ripple{i}' for i in range(3)), *(f'fish{i}' for i in range(13))]


def water(name, wool, night):
    colors = NIGHT if night else DAY
    im = Image.new('RGBA', (WATER_W, WATER_H))
    draw = ImageDraw.Draw(im)

    def line(x, y, w, color):
        if w > 0:
            color = rgb(color) if isinstance(color, str) else color
            draw.rectangle((x - WATER_X, y - WATER_Y, x - WATER_X + w - 1, y - WATER_Y), fill=(*color, 255))

    kind, i = name.rstrip('0123456789'), int(name[len(name.rstrip('0123456789')):] or 0)
    light = colors['water_light']
    if kind == 'face':  # 물에 비친 얼굴. 가운데 줄만 옆으로 흔들린다
        _, _, face, _, eye, *_ = WOOL[wool]
        for y, x, w, color in ((0, 0, 3, face), (1, i, 4, face), (1, i + 2, 1, eye), (2, 1, 2, face)):
            line(73 + x, 27 + y, w, tuple(int(a * .6 + b * .4) for a, b in zip(rgb(color), rgb(colors['water']))))
    elif kind == 'ripple':
        line(72, 26 if i == 2 else 27, 2 + i * 2, light)
        line(72 + i, 29, 2 + i * 2, light)
        line(73 + i * 2, 28, 1 if i else 0, light)
    elif kind == 'fish':
        if i < len(FISH_Y):
            x, y, tail = 82 + i, FISH_Y[i], (i < 4) - (i > 4)
            for dx, dy, w in ((0, 0, 4), (1, 1, 2), (-1, tail, 1)):
                line(x + dx, y + dy, w, FISH[night])
            line(x + 3, y, 1, '#111111')
        if i < 3:
            line(80 - i, 28, 3 + i * 2, light)
        if i > 7:
            line(94 - i, 28, (i - 7) * 3, light)
    return im


# ---- 움직임: 한 컷 150ms. 어떤 양이든 배경이 정한 행동을 한다 ----

TICK = 150
GROUND = {'field': 25, 'ranch': 18, 'hill': 25, 'pond': 20}  # 서 있는 lump의 등이 오는 줄. 발은 9칸 아래
JUMP = (0, 3, 5, 6, 6, 5, 3, 0)


def cut(x, pose, left=False, up=0, shadow=True, water='none'):
    return x, up, pose, left, shadow, water


def hold(n, x, pose, blinks=(), blink=None, **more):
    return [cut(x, blink if i in blinks else pose, **more) for i in range(n)]


def idle(n, x, left=False, blinks=(7, 19, 33)):
    return hold(n, x, 'stand', blinks, 'blink', left=left)


def lie(n, x, blinks=(12, 13, 34, 35)):
    return hold(n, x, 'lie', blinks, 'lie_blink')


def walk(a, b):
    return [cut(x, f'walk{i % 4}', left=b < a) for i, x in enumerate(range(a, b, 1 if b > a else -1))]


def run(a, b):
    return [cut(x, f'walk{i % 4}', left=b < a, up=i % 2) for i, x in enumerate(range(a, b, 3 if b > a else -3))]


def hop(a, b, left=False, ups=JUMP):
    n = len(ups)
    return [cut(round(a + (b - a) * (i + 1) / n), 'walk0' if up else 'stand', left, up) for i, up in enumerate(ups)]


def graze(x):
    return [
        *hold(2, x, 'look'), *hold(16, x, 'eat'), *hold(2, x, 'look'),
        *hold(7, x, 'chew_long'), *hold(4, x, 'chew'), *idle(4, x),
    ]


def field_moves():
    return [
        *walk(-18, 30), *idle(4, 30), *graze(30),
        *hop(30, 30), *idle(2, 30), *hop(30, 30), *idle(3, 30),
        *run(30, 97), *idle(3, 96), *run(96, 18), *idle(3, 18, left=True), *run(18, 60), *idle(6, 60),
        *lie(48, 60), *idle(8, 60), *walk(60, 122),
    ]


def ranch_moves():
    on_hay = dict(up=5, shadow=False)
    return [
        *idle(10, 72, left=True), *walk(72, 34), *idle(3, 34, left=True),
        *(hold(12, 34, 'look', left=True) + idle(6, 34, left=True, blinks=())) * 3,
        *hop(34, 34, left=True), *idle(6, 34, left=True),
        *hop(34, 22, left=True, ups=(3, 6, 8, 8, 7, 5)),
        *hold(24, 22, 'perch', (10,), 'perch_blink', left=True, **on_hay),
        *hold(30, 24, 'perch', (6, 7, 20), 'perch_blink', **on_hay),
        *hop(24, 40, ups=(8, 9, 8, 6, 3, 0)), *idle(6, 40),
        *lie(50, 40), *idle(6, 40), *walk(40, 72), *idle(20, 72),
    ]


def hill_moves():
    roll = [2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 2, 3]  # 천천히 구르기 시작해 빨라졌다가 멈춘다
    return [
        *walk(-18, 14), *idle(3, 14), *graze(14), *walk(14, 60), *idle(4, 60),
        *idle(22, 60, left=True, blinks=(9,)), *hop(60, 60, left=True), *idle(20, 60, left=True, blinks=(6, 7)),
        *hold(3, 60, 'look', left=True), *hold(2, 60, 'ball0'),
        *(c for i, n in enumerate(roll, 1) for c in hold(n, round(60 - 52 * i / 12), f'ball{i % 8}')),
        *hold(2, 7, 'back'), *hold(2, 8, 'back'),
        *(cut(8, 'back_kick' if i in (14, 15, 18, 19, 36, 37) else 'back_blink' if i in (9, 27, 28) else 'back') for i in range(42)),
        cut(8, 'back', up=2), cut(8, 'stand', up=1), *idle(12, 8, blinks=(5, 6)), *run(8, 122),
    ]


def pond_moves():
    def gaze(n, pose='look'):
        return [cut(55, pose, water=f'face{i // 6 % 2}') for i in range(n)]

    drink = [
        *hold(1, 55, 'look'), *(cut(55, 'eat', water=f'ripple{i // 3 % 3}') for i in range(12)),
        *hold(1, 55, 'look'), *idle(5, 55),
    ]
    startled = [*hold(4, 55, 'stand'), *hop(55, 47, ups=(3, 6, 7, 6, 3, 0)), *hold(3, 47, 'stand')]
    return [
        *idle(6, 6), *walk(6, 55), *idle(5, 55),
        *gaze(18), *gaze(2, 'look_blink'), *gaze(30), *gaze(2, 'look_blink'), *gaze(10), *idle(6, 55),
        *drink, *drink, *((*c[:5], f'fish{i}') for i, c in enumerate(startled)),
        *idle(14, 47, blinks=(5, 6)), *lie(44, 47, (12, 13, 33, 34)), *idle(5, 47),
        *idle(3, 47, left=True), *walk(47, 6), *idle(6, 6, left=True),
    ]


def sulk():
    """한자리에 돌아앉아 있다. 가끔 꼬리를 씰룩이고 한참 돌아본다"""
    return [
        cut(52, 'rear_tail' if i in (20, 21, 24, 25, 86, 87) else 'rear_look' if 40 <= i < 68 else 'rear')
        for i in range(100)
    ]


# 걸을 때 말하는 때. 쉬는 동안(엎드리기, 버둥거리기)에도 말하고, 삐지면 늘 말한다
TALK = {'field': (21, 53), 'ranch': (0, 46), 'hill': (75, 115), 'pond': (0, 48)}


def say(name, cuts):
    a, b = TALK.get(name, (0, len(cuts)))
    return [(*c, a <= i < b or c[2].startswith(('lie', 'back'))) for i, c in enumerate(cuts)]


MOVES = {'field': field_moves, 'ranch': ranch_moves, 'hill': hill_moves, 'pond': pond_moves}


def squeeze(cuts):
    """같은 컷이 이어지면 [몇 컷, x, 뜬 높이, 그림, 왼쪽, 그림자, 물, 말하는지] 하나로 줄인다"""
    out = []
    for c in cuts:
        c = [c[0], c[1], c[2], int(c[3]), int(c[4]), c[5], int(c[6])]
        if out and out[-1][1:] == c:
            out[-1][0] += 1
        else:
            out.append([1, *c])
    return out


def dump(moves):
    """컷 하나를 한 줄에 쓴다"""
    text = json.dumps({**moves, 'sulk': None, 'scenes': None})
    lines = lambda cuts: '[\n' + ',\n'.join(json.dumps(c) for c in cuts) + '\n]'
    scenes = ',\n'.join(f'"{name}": {lines(cuts)}' for name, cuts in moves['scenes'].items())
    text = text.replace('"sulk": null', f'"sulk": {lines(moves["sulk"])}')
    return text.replace('"scenes": null', f'"scenes": {{\n{scenes}\n}}') + '\n'


if __name__ == '__main__':
    for folder in ('sheep', 'clothes', 'bubble', 'background', 'water'):
        shutil.rmtree(OUT / folder, ignore_errors=True)

    def save(im, path):
        path = OUT / f'{path}.png'
        path.parent.mkdir(parents=True, exist_ok=True)
        im.save(path, optimize=True)

    TIMES = (('day', DAY), ('night', NIGHT))
    tops = {}
    for shape in BODY:
        eyes, states = looks(shape)
        tops[shape] = {}
        for state, poses in states.items():
            for wool in WOOL:
                sheet = strip([color_in(im, inks(wool, state)) for im in poses.values()])
                save(sheet, f'sheep/{shape}_{wool}/{state}')
            for time, colors in TIMES:
                save(silhouette(sheet, colors['grass_dark']), f'sheep/{shape}_shadow/{state}_{time}')

            wear = {
                'hat': {pose: hat(im, pose, shape, eyes.get(pose)) for pose, im in poses.items()},
                'socks': {pose: socks(im, pose) for pose, im in poses.items()},
            }
            if state not in ('dusty', 'dirty'):  # 둘은 몸이 뽀송할 때와 같아서 옷도 같다
                for item, drawn in wear.items():
                    dyed = [strip([dye(im, color) for im in drawn.values()]) for color in (*COLORS, 'rainbow')]
                    shadows = [silhouette(dyed[0], colors['grass_dark']) for _, colors in TIMES]
                    save(stack([*dyed, *shadows]), f'clothes/{shape}_{state}_{item}')

            # 말풍선이 머리를 가리지 않게, 맨머리와 모자의 맨 윗줄
            still = ('rear', 'rear_look') if state == 'sulky' else ('stand',)
            top = lambda ims: min(y for pose in still for _, y in cells(ims[pose], 'WwFfESsczml123'))
            tops[shape][state] = [top(poses), min(top(poses), top(wear['hat']))]
    for state, text in SAY.items():
        save(bubble(text), f'bubble/{state}')
    for night, (time, _) in enumerate(TIMES):
        for place in (field, ranch, hill, pond):
            save(background(place, bool(night)), f'background/{place.__name__}_{time}')
        for wool in WOOL:
            save(strip([water(name, wool, night) for name in WATER]), f'water/{wool}_{time}')
    moves = dict(
        tick=TICK, cell=[CELL_W, CELL_H], gap=GAP, poses=list(states['fluffy']), sulky_poses=list(states['sulky']),
        colors=[*COLORS, 'rainbow'], tops=tops, bubble={state: bubble(text).width for state, text in SAY.items()},
        water=dict(box=[WATER_X, WATER_Y, WATER_W, WATER_H], cuts=WATER), ground=GROUND,
        sulk=squeeze(say('sulk', sulk())),
        scenes={name: squeeze(say(name, cuts())) for name, cuts in MOVES.items()},
    )
    (OUT / 'moves.json').write_text(dump(moves), encoding='utf-8', newline='\n')
