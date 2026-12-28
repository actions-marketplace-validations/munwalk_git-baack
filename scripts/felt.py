"""펠트 양 15마리의 다섯 상태, 옷, 배경, 움직임을 만들어 assets/felt에 넣는다. 3분쯤 걸린다.

py scripts/felt.py                (Pillow, numpy, opencv-python 필요)
py scripts/felt.py dirty clothes  이름을 적으면 그것만: 상태 이름, clothes, bubble, background, moves
"""
import json
import math
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

OUT = Path(__file__).parent.parent / 'assets' / 'felt'


def rgb(code):
    return np.array([int(code[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255


def pts(p):
    return np.array(p, np.float32)


def rot(p, cx, cy, deg):
    t = math.radians(deg)
    turn = np.array([[math.cos(t), math.sin(t)], [-math.sin(t), math.cos(t)]], np.float32)
    return (np.asarray(p, np.float32) - [cx, cy]) @ turn + [cx, cy]


def ell(x, y, a, b=None):
    t = np.linspace(0, 2 * math.pi, 40, endpoint=False)
    return np.stack([x + a * np.cos(t), y + (b or a) * np.sin(t)], 1)


def smooth(p, n=10):
    """점들을 부드럽게 잇는 닫힌 곡선"""
    p, q = pts(p), []
    for i in range(len(p)):
        a, b, c, d = p[i - 1], p[i], p[(i + 1) % len(p)], p[(i + 2) % len(p)]
        for t in np.linspace(0, 1, n, endpoint=False):
            q.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(q)


# ---- 펠트지: 오려 붙인 천 한 장마다 그림자, 잘린 옆면, 바느질을 그린다 ----

def noise(h, w, s, seed):
    a = cv2.GaussianBlur(np.random.default_rng(seed).normal(size=(h, w)).astype(np.float32), (0, 0), s)
    return a / a.std()


def fibre(h, w, seed=4):
    """펠트지 표면의 엉킨 섬유와 얼룩"""
    r, a = np.random.default_rng(seed), np.zeros((h, w), np.float32)
    for _ in range(int(h * w / 75)):
        x, y, t = r.uniform(0, w), r.uniform(0, h), r.uniform(0, 6.28)
        k, l, p = r.normal(0, 1.2), r.uniform(6, 17), []
        for _ in range(5):
            p.append((x, y))
            x += l / 5 * math.cos(t)
            y += l / 5 * math.sin(t)
            t += k / 3
        cv2.polylines(a, [np.int32(np.array(p) * 8)], False, float(r.choice([-1, 1]) * r.uniform(.35, 1)), 1, cv2.LINE_AA, 3)
    return a * .034 + noise(h, w, .8, seed + 1) * .016 + noise(h, w, 14, seed + 2) * .014


class Page:
    def __init__(self, w, h, bg='#808080', seed=3):
        self.w, self.h, self.n = w, h, 0
        self.tex = fibre(h, w)
        self.wx, self.wy, self.ex = noise(h, w, 16, 31), noise(h, w, 16, 32), noise(h, w, 1.1, 33)
        self.r = np.random.default_rng(seed)
        self.yy, self.xx = np.mgrid[0:h, 0:w].astype(np.float32)
        self.im = np.clip(rgb(bg) * (1 + self.tex[..., None]), 0, 1)

    def shift(self, m, dx, dy, blur):
        return cv2.GaussianBlur(cv2.warpAffine(m, np.float32([[1, 0, dx], [0, 1, dy]]), (self.w, self.h)), (0, 0), blur)

    def lay(self, poly, col, wob=.85, lift=.55, stitch=None, inset=6, tw=2, on=8, off=7):
        """천 한 장을 얹고, 그 모양을 돌려준다"""
        m = np.zeros((self.h, self.w), np.float32)
        cv2.fillPoly(m, [np.int32(np.round(pts(poly) * 16))], 1., cv2.LINE_AA, 4)
        m = cv2.remap(m, self.xx + self.wx * wob, self.yy + self.wy * wob, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        m = np.clip((cv2.GaussianBlur(m, (0, 0), 1.1) - .5 + self.ex * .045) * 1.9 + .5, 0, 1)
        self.n += 1
        shadow = np.maximum(self.shift(m, 3 * lift, 5 * lift, 4.2 * lift) * .38, self.shift(m, 1, 2, 1.3) * .34)
        self.im *= 1 - shadow[..., None] * np.array([.86, .92, .9], np.float32)
        move = np.float32([[1, 0, self.n * 211 % self.w], [0, 1, self.n * 97 % self.h]])
        t = cv2.warpAffine(self.tex, move, (self.w, self.h), borderMode=cv2.BORDER_REFLECT)
        edge = cv2.GaussianBlur(m, (0, 0), 1.8)
        light = (cv2.Sobel(edge, cv2.CV_32F, 1, 0) * .55 + cv2.Sobel(edge, cv2.CV_32F, 0, 1) * .85) / 8 * .95
        c = rgb(col) if isinstance(col, str) else col
        a = m[..., None]
        self.im = self.im * (1 - a) + np.clip(c * (1 + t * 1.05 + light)[..., None], 0, 1) * a
        if stitch:
            self.sew(m, rgb(stitch), inset, tw, on, off)
        return m

    def thread(self, a, b, c, tw):
        a, b = pts(a), pts(b)
        x0, y0 = np.maximum(np.int32(np.minimum(a, b) - 8), 0)
        x1, y1 = np.int32(np.maximum(a, b) + 9)
        part = np.ascontiguousarray(self.im[y0:y1, x0:x1].astype(np.float32))
        if not part.size:
            return

        def line(im, dx, dy, col, w):
            o = np.array([dx - x0, dy - y0], np.float32)
            at = lambda p: tuple(int(v) for v in np.round((p + o) * 8))
            cv2.line(im, at(a), at(b), tuple(float(v) for v in col), w, cv2.LINE_AA, 3)

        dark = part.copy()
        line(dark, .8, 1.8, (0, 0, 0), tw + 1)
        part = np.ascontiguousarray(part * .62 + dark * .38)
        line(part, 0, 0, c * .86, tw)
        line(part, -.4, -.6, np.clip(c * 1.08, 0, 1), max(1, tw - 2))
        self.im = self.im.astype(np.float32)
        self.im[y0:y1, x0:x1] = part

    def sew(self, m, c, inset, tw, on, off):
        """가장자리에서 inset만큼 안쪽을 따라 박음질한다"""
        inside = cv2.distanceTransform((m > .5).astype(np.uint8), cv2.DIST_L2, 5) > inset
        for contour in cv2.findContours(inside.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0]:
            p, i = contour[:, 0].astype(np.float32), 0
            if len(p) < 40:
                continue
            while i < len(p) - on:
                l = int(on * self.r.uniform(.75, 1.3))
                a, b = p[i], p[min(i + l, len(p) - 1)]
                if min(*a, *b) > 4 and max(a[0], b[0]) < self.w - 4 and max(a[1], b[1]) < self.h - 4:
                    self.thread(a + self.r.normal(0, .7, 2), b + self.r.normal(0, .7, 2), c, tw)
                i += l + int(off * self.r.uniform(.75, 1.3))

    def bead(self, x, y, r, col):
        """구슬 눈"""
        near = lambda dx, dy, size: np.clip(1 - np.hypot(self.xx - x + dx, self.yy - y + dy) / size, 0, 1)[..., None]
        self.im *= 1 - near(-r * .25, -r * .5, r * 1.5) * .7
        d = np.hypot(self.xx - x, self.yy - y)[..., None]
        a = np.clip(r - d + .5, 0, 1)
        self.im = self.im * (1 - a) + np.clip(rgb(col) * (1.25 - .4 * d / r) + near(r * .35, r * .4, r * .42) * .6, 0, 1) * a


# ---- 배경 네 가지 ----

WIDTH, HEIGHT, HORIZON = 830, 300, 140
DAY = dict(sky='#b7d3e6', cloud='#eef2f3', far='#a5c38b', mid='#93b577', near='#84a964', dash='#6f9552', sun='#f0dd8e',
           barn='#a8584a', roof='#6b4b45', door='#e6dccb', wood='#a27a5c', tree='#5f8a4e', trunk='#7a5c48', pond='#8db3d3',
           wave='#c6dcea', hay='#dcbf6a', dot='#f0edc4', thread='#e9eed8', barn_thread='#e9eed8', hay_thread='#a88a3e')
NIGHT = dict(sky='#1f2540', cloud='#323a5c', far='#2f4440', mid='#2b4038', near='#30463a', dash='#263a30', sun='#eee6b8',
             barn='#613b3e', roof='#40302f', door='#e2c56f', wood='#6a4f44', tree='#2b4430', trunk='#4a3a34', pond='#364c78',
             wave='#5a73a3', hay='#8c7a4a', dot='#b9bda0', thread='#6f8576', barn_thread='#a07b72', hay_thread='#5f5230')
SUN = dict(field=720, ranch=735, hill=125, pond=710)
CLOUDS = dict(field=((155, 46, 1), (465, 68, 1.1)), ranch=((335, 46, 1), (535, 76, .9)), hill=((315, 40, 1.1),),
              pond=((210, 54, 1), (510, 42, .9)))
FAR = dict(field=[(-30, 120), (200, 110), (400, 92), (600, 108), (860, 120)],
           ranch=[(-30, 134), (300, 118), (560, 100), (860, 92)],
           pond=[(-30, 122), (280, 114), (450, 96), (600, 104), (860, 120)])


def background(name, night):
    c = NIGHT if night else DAY
    page, r, horizon = Page(WIDTH, HEIGHT, c['sky']), np.random.default_rng(7), HORIZON

    def lay(p, col, wob=1.1, lift=.55, **k):
        page.lay(p, col, wob, lift, **k)

    def hill(p, col):
        lay(smooth([(-40, HEIGHT + 40), *p, (WIDTH + 40, HEIGHT + 40)], 12), col, stitch=c['thread'], inset=7, on=10, off=9)

    def tree(x, y, s):
        lay([(x - 5 * s, y - 26 * s), (x + 5 * s, y - 26 * s), (x + 6 * s, y), (x - 6 * s, y)], c['trunk'])
        crown = [(-27, 32), (-26, 58), (-9, 73), (12, 72), (27, 55), (25, 30), (0, 22)]
        lay(smooth([(x + a * s, y - b * s) for a, b in crown]), c['tree'])

    def fence(x0, x1, y):
        for x in np.arange(x0 + 8, x1, 62):
            lay([(x, y - 14), (x + 7, y - 14), (x + 7, y + 16), (x, y + 16)], c['wood'])
        for q, tilt in ((-7, -.2), (5, .25)):
            rail = [(x0, y + q), (x1, y + q), (x1, y + q + 5), (x0, y + q + 5)]
            lay(rot(rail, (x0 + x1) / 2, y, tilt), c['wood'], .8)

    x = SUN[name]
    if night:
        for _ in range(15):
            lay(ell(r.uniform(20, 810), r.uniform(14, 104), 2.2), '#cfd2dc', .2, .2)
        moon = [(-6, 22), (14, 28), (24, 46), (14, 64), (-6, 70), (6, 58), (10, 46), (6, 33)]
        lay(smooth([(x + a, b) for a, b in moon]), c['sun'], .6)
    else:
        lay(rot([(x - 17, 28), (x + 17, 28), (x + 17, 62), (x - 17, 62)], x, 45, 3), c['sun'])
    for x, y, s in CLOUDS[name]:
        puff = [(-32, 8), (-29, -3), (-12, -6), (-3, -12), (13, -9), (18, -2), (33, 1), (32, 8)]
        lay(smooth([(x + a * s, y + b * s) for a, b in puff]), c['cloud'])

    if name == 'hill':
        hill([(-30, 176), (130, 112), (280, 82), (420, 112), (560, 156), (860, 150)], c['far'])
        hill([(-30, 170), (200, 164), (430, 150), (620, 118), (780, 132), (860, 122)], c['mid'])
        tree(662, 136, 1.15)
        horizon = 182
        for x, y in ((268, 163), (348, 150)):  # 멀리 있는 양 두 마리
            for leg in (3, 17):
                lay([(x + leg, y), (x + leg + 3, y), (x + leg + 3, y + 12), (x + leg, y + 12)], c['trunk'], lift=.3)
            lay(ell(x + 12, y - 2, 14, 9), rgb('#f0ede4') * (.72 if night else 1), lift=.4)
            lay(ell(x + 26, y - 5, 6), '#4b454b', lift=.4)
    else:
        hill(FAR[name], c['far'])
    g = horizon
    hill([(-30, g + 3), (210, g - 2), (430, g + 2), (640, g - 2), (860, g + 2)], c['near'])

    if name == 'ranch':
        fence(212, 850, 156)
        lay([(60, 92), (170, 92), (172, 176), (58, 176)], c['barn'], stitch=c['barn_thread'])
        lay([(48, 96), (74, 64), (115, 46), (156, 64), (182, 96)], c['roof'])
        lay(ell(115, 82, 8), c['door'])
        lay([(94, 130), (136, 130), (136, 177), (94, 177)], c['door'])
        lay([(198, 158), (240, 157), (241, 184), (198, 184)], c['hay'], stitch=c['hay_thread'], on=7, off=6)
    if name == 'pond':
        fence(165, 395, 158)
        tree(68, 166, 1)
        tree(130, 176, .95)
        lay(smooth([(486, 196), (540, 176), (640, 172), (730, 180), (748, 200), (690, 214), (560, 216)]), c['pond'])
        for x, y, w in ((540, 190, 44), (640, 200, 30)):
            page.thread((x, y), (x + w, y), rgb(c['wave']), 3)

    for _ in range(26):  # 풀잎 바느질
        x, y = r.uniform(16, 800), r.uniform(g + 26, HEIGHT - 12)
        if (name == 'pond' and 470 < x < 760 and y < 224) or (name == 'ranch' and x < 250 and y < 194):
            continue
        page.thread((x, y), (x + r.uniform(8, 13), y), rgb(c['dash']), 3)
    for _ in range(9):
        x, y = r.uniform(20, 810), r.uniform(226, HEIGHT - 14)
        lay(ell(x, y, 3.2), c['dot'], .2, .25)
    return Image.fromarray((np.clip(page.im, 0, 1) * 255).astype(np.uint8))


# ---- 양: 오른쪽을 본다. 자리는 칸 단위이고 한 칸은 UNIT픽셀 ----

UNIT, CELL_W, CELL_H = 9.4, 236, 204
MIDDLE = np.float32([6.5, 5])  # 몸 중심. 그림 한가운데에 온다
CENTER = np.float32([CELL_W / 2, CELL_H / 2])

LUMP = dict(
    body=[(1, 4.6), (1.7, 2.5), (3.8, 1.35), (5.1, .3), (7.1, .25), (8.4, 1), (9.7, .25), (11.4, .5), (12.5, 1.7), (13.1, 4),
          (12.6, 6.4), (10.8, 7.9), (7, 8.15), (3.4, 8), (1.5, 6.9)],
    head=[(11.6, 1.7), (13.6, 1.15), (15, 2), (15.75, 3.5), (15.4, 5.2), (14.1, 6.1), (12.5, 5.7), (11.4, 4.2)],
    ear=[(10.4, 2.3), (11.9, 1.9), (12.7, 2.6), (11.8, 3.4), (10.5, 3.5)], ear_stitch=((11.9, 2.35), (12.3, 2.95)),
    eye=(14.1, 3.3), legs=(4.9, 10.9, 2.9, 8.9), tail=0, cut=smooth, hat=(13.55, 1.55, 9), tuft=(5.6, 3.5),
    shorn=[(2, 4.6), (3.8, 3.7), (7, 3.4), (10.4, 3), (12.4, 3.3), (12.8, 5), (11.8, 6.8), (8, 7.15), (4, 7.1), (2.2, 6.1)])
LOAF = {**LUMP, 'body': [(.6, .7), (12.1, .3), (12.4, 7.7), (.9, 8.1)], 'legs': (4.6, 11, 2.4, 8.9),
        'head': [(11.3, 1.3), (15.7, 1.6), (15.6, 5.6), (11.6, 5.5)], 'cut': pts, 'hat': (13.55, 1.65, -3), 'tuft': (4.2, 3.4),
        'shorn': [(1.5, 3.5), (12.2, 3), (12.3, 7), (1.8, 7.2)]}
NOODLE = dict(
    body=[(1, 5.6), (2, 4), (3.8, 3.1), (5.4, 2.6), (7.2, 2.7), (8.8, 3), (9.7, 2.6), (10.1, 1.5), (10.8, .2), (12, -.6),
          (13.4, -.1), (13.7, 1.6), (13.4, 3.6), (13.1, 5.5), (12.2, 7.1), (10.6, 7.9), (7, 8.15), (3.4, 8), (1.6, 7.1)],
    head=[(11.5, .3), (13.2, -.1), (14.9, .5), (16.3, 1.7), (15.8, 2.9), (14, 3.4), (12.3, 3.1), (11.3, 1.8)],
    ear=[(10.2, .9), (11.6, .4), (12.5, 1), (11.7, 1.8), (10.4, 2)], ear_stitch=((11.5, .8), (11.9, 1.4)),
    eye=(13.9, 1.4), legs=(4.9, 10.6, 2.9, 8.6), tail=1, cut=smooth, hat=(13, .2, 7), tuft=(5.2, 4.5),
    shorn=[(1.6, 5.6), (3.2, 4.7), (6, 4.4), (9, 4.3), (10.5, 3.5), (11.1, 1.6), (11.7, .4), (12.9, .4), (13, 1.8), (12.6, 4.2),
           (12.1, 6.2), (10.6, 7.1), (7, 7.3), (3.2, 7.2), (1.8, 6.6)])
SHAPES = dict(lump=LUMP, loaf=LOAF, noodle=NOODLE)
NECK = {6: .45, 7: .9, 8: 1, 9: 1, 10: 1, 11: 1, 12: .7, 13: .3}  # 목을 움직일 때 따라오는 NOODLE 몸의 점
SHORN_NECK = {4: .45, 5: .9, 6: 1, 7: 1, 8: 1, 9: .7, 10: .3}

DARK, LIGHT = '#1c1a1c', '#f2efe6'
COLORS = dict(
    milky=dict(wool='#f3efe4', face='#dca182', leg='#8a6450', thread='#a99f8c', eye=DARK, ear=.8),
    smudgy=dict(wool='#f3efe4', face='#4b454b', leg='#4b454b', thread='#a99f8c', eye=LIGHT, ear=1.3),
    toasty=dict(wool='#a87a58', face='#ead0b0', leg='#6b4a38', thread='#e4c9a6', eye=DARK, ear=.8),
    dusty=dict(wool='#a3a6ab', face='#57565f', leg='#57565f', thread='#e3e3e0', eye=LIGHT, ear=1.3),
    inky=dict(wool='#4a464f', face='#cf9b80', leg='#33303a', thread='#a8a3ad', eye=DARK, ear=.8))
COLORS['inky-night'] = {**COLORS['inky'], 'thread': '#e6e1ea'}  # 까만 양은 밤에 실이 밝아야 보인다

# 여덟 컷 걷기: 디딘 발은 땅에 붙은 채 뒤로, 든 발은 앞으로 간다
STEPS = [(1, 0), (.5, 0), (0, 0), (-.5, 0), (-1, 0), (-.5, .45), (0, .6), (.5, .45)]
WALK = UNIT * .95 / 2  # 걸을 때 한 컷에 나아가는 거리
RUN, STRIDE = 12.5, 9  # 뛸 때 한 컷에 나아가는 거리와 한 걸음의 컷 수


def walk(k):
    a, b = STEPS[k], STEPS[(k + 4) % 8]
    return dict(legs=[x * .95 for x, _ in (b, a, a, b)], lifts=[y for _, y in (b, a, a, b)])


def gallop(k):
    """뒷발 둘이 차례로 차고, 앞발 둘이 차례로 받치고, 네 발을 모아 잠깐 뜬다"""
    legs, lifts, a = [], [], RUN / UNIT
    for lands in (0, 3, 1, 4):
        q = (k - lands) % STRIDE
        t = max(0, (q - 2) / (STRIDE - 2))
        legs.append(a * (1 - q) if q < 3 else -a * math.cos(math.pi * t))
        lifts.append(0 if q < 3 else 1.15 * math.sin(math.pi * t))
    return dict(legs=legs, lifts=lifts, pitch=(-1, -2.5, -2.5, -1, 1.5, 3, 2.5, 1, 0)[k],
                sink=(.1, .05, -.1, -.05, .1, .15, .05, -.1, 0)[k])


def flop(a, **k):
    """누워서 다리가 한쪽으로 쏠린 모습"""
    return dict(legs=[a * .75, a, a * .75, a], **k)


# 다리 순서: 뒤-먼, 앞-먼, 뒤-가까운, 앞-가까운
POSES = {
    **{f'walk{k}': walk(k) for k in range(8)}, 'stand': {}, 'blink': dict(shut=True),
    **{f'run{k}': gallop(k) for k in range(STRIDE)}, 'skid': dict(legs=(.8, 1.1, .9, 1.2), sink=.25),
    'crouch': dict(sink=.95, legs=(-.25, .3, -.3, .25)), 'squash': dict(sink=1.5, legs=(-.5, .5, -.55, .45)),
    'air': dict(legs=(-.8, .7, -.9, .8), lifts=[.35] * 4), 'nod': dict(neck=24), 'spring': dict(neck=-10),
    'bow1': dict(lean=10, sink=.45, head=12), 'bow2': dict(lean=21, sink=1.15, head=32), 'bow3': dict(lean=21, sink=1.15, head=22),
    'dip1': dict(neck=28), 'dip2': dict(neck=58), 'dip3': dict(neck=74), 'dip4': dict(neck=82),
    'tip45': flop(-.25, angle=-45), 'tip90': flop(-.35, angle=-90), 'tip135': flop(-.5, angle=-135),
    'back': dict(angle=-180), 'back_shut': dict(angle=-180, shut=True), 'kick': dict(angle=-180, kick=True),
    'sway1': flop(.75, angle=-180), 'sway2': flop(-.6, angle=-180), 'sway3': flop(.3, angle=-180),
    'up1': dict(neck=-9, stretch=.5), 'up2': dict(neck=-18, stretch=1.2), 'up2_shut': dict(neck=-18, stretch=1.2, shut=True)}

BOW, DIP = ['bow1', 'bow2', 'bow3'], ['dip1', 'dip2', 'dip3', 'dip4']
TIP = ['tip45', 'tip90', 'tip135', 'back', 'back_shut', 'kick', 'sway1', 'sway2', 'sway3']
BASE = [*(f'walk{k}' for k in range(8)), 'stand', 'blink']
RUNNING = ['crouch', *(f'run{k}' for k in range(STRIDE)), 'skid']
# 그림 파일마다 들어 있는 컷. 장면에 쓰는 파일만 골라 담는다
SHEETS = dict(
    lump=dict(base=BASE, graze=BOW, run=RUNNING, jump=['crouch', 'squash', 'air'], own=[]),
    loaf=dict(base=BASE, graze=BOW, run=RUNNING, jump=['crouch', 'air'], own=TIP),
    noodle=dict(base=BASE, graze=DIP, run=RUNNING, jump=['crouch', 'squash', 'air', 'nod', 'dip1', 'spring'],
                own=['up1', 'up2', 'up2_shut']))


def parts(shape, shorn=False, legs=(0,) * 4, lifts=(0,) * 4, neck=0, stretch=0, lean=0, sink=0, pitch=0, head=0, kick=False, **_):
    """자세를 잡은 조각들. 돌리기 전, 칸 단위"""
    s, legs_out = SHAPES[shape], []
    for i, x in enumerate(s['legs']):
        dx, up, long = legs[i], lifts[i], 3.4 if lean and i % 2 == 0 else 0
        toe = .7 if kick and i == 3 else 0
        legs_out.append(pts([(x - .45, 6.6 - up - long), (x + .55, 6.6 - up - long), (x + .6 + dx + toe, 10.05 - up),
                             (x - .5 + dx + toe, 10.15 - up)]))
    trunk = lambda p: rot(rot(p, 8.9, 8, lean), 6.5, 6, pitch) + np.float32([0, sink])
    bend = lambda p, k=1: rot(p, 10.6, 4.9, neck * k) - np.float32([0, stretch * k])
    face = lambda p: trunk(bend(rot(p, 12, 4, head)))
    body = pts(s['shorn' if shorn else 'body'])
    if neck or stretch:
        for i, k in (SHORN_NECK if shorn else NECK).items():
            body[i] = bend([body[i]], k)[0]
    t = s['tail']
    tail = [(1, 4.8), (1.7, 4.4), (2.4, 5), (1.8, 5.6), (1.1, 5.4)] if shorn else \
        [(-.1, 3.6 + t), (1, 3 + t), (1.6, 4.1 + t), (1, 5.2 + t), (.1, 4.8 + t)]
    x, y, tilt = s['hat']
    return dict(legs=legs_out, tail=trunk(smooth(tail)), trunk=trunk, face=face, hat=face([(x, y), rot([(x + 1, y)], x, y, tilt)[0]]),
                body=trunk(s['cut'](body)), head=s['cut'](face(s['head'])), ear=smooth(face(s['ear'])),
                ear_stitch=face(s['ear_stitch']), eye=face([s['eye']]), perch=face([(12.4, -.55)]))


STATES = ('fluffy', 'dusty', 'dirty', 'shorn', 'sulky')


def mix(a, b, k):
    return rgb(a) * (1 - k) + rgb(b) * k


def bright(color):
    return float(rgb(color).mean())


def tone(c, state):
    """상태에 맞춘 털, 얼굴, 다리 색"""
    wool, face, leg = c['wool'], c['face'], c['leg']
    if state == 'dusty':
        return mix(wool, '#a89f8d', .38), mix(face, '#a89f8d', .18), mix(leg, '#a89f8d', .22)
    if state == 'dirty':
        mud, k = ('#7d6348', .5 if bright(wool) > .6 else .38) if bright(wool) > .4 else ('#6e5a45', .38)
        return mix(wool, mud, k), mix(face, '#7d6348', .25), mix(leg, '#5b4330', .5)
    if state == 'sulky':
        return mix(wool, '#8f8069', .28), mix(face, '#8f8069', .12), mix(leg, '#8f8069', .2)
    if state == 'shorn':
        return mix(wool, '#e6b9a2', .42), rgb(face), rgb(leg)
    return rgb(wool), rgb(face), rgb(leg)


def half_shut(page, x, y, face, tilt, turn=0):
    """눈 위쪽을 얼굴 천으로 덮어 심드렁하게 만든다"""
    t = math.radians(tilt + turn)
    dx, dy = page.xx - x, page.yy - y
    along, down = dx * math.cos(t) + dy * math.sin(t), dy * math.cos(t) - dx * math.sin(t) + .4
    near = np.clip(5.2 - np.hypot(dx, dy), 0, 1)
    up = (np.clip(.5 - down, 0, 1) * near)[..., None]
    line = (np.clip(1.1 - np.abs(down), 0, 1) * np.clip(5.6 - np.abs(along), 0, 1) * near)[..., None] * .75
    page.im = page.im * (1 - up) + np.clip(face * (1 + page.tex[..., None]), 0, 1) * up
    page.im = page.im * (1 - line) + face * .45 * line


def grime(page, at, shape, wool, state):
    """먼지: 보풀과 실밥. 꼬질: 진흙과 풀"""
    dark, low = bright(wool) < .4, 1.2 if shape == 'noodle' else 0
    r = np.random.default_rng(dict(lump=3, loaf=8, noodle=5)[shape])

    def blob(x, y, a, b, col):
        ring = [(x + a * math.cos(t) * r.uniform(.72, 1.2), y + b * math.sin(t) * r.uniform(.72, 1.2))
                for t in np.linspace(0, 2 * math.pi, 8, endpoint=False)]
        page.lay(at(smooth(ring, 6)), col, .5, .22)

    if state == 'dusty':
        lint = '#c3b8a4' if dark else '#988d7a'
        for x, y, a, b in ((3.5, 4.5 + low * .8, 1.15, .62), (8.6, 3.4 + low * .75, 1.25, .6), (6.3, 6.5, 1.5, .6), (10.9, 5.6, .8, .55)):
            blob(x, y, a, b, mix(lint, wool, .42))
        for x, y, turn in ((3, 6.3, -20), (6, 4.1 + low * .6, 25), (8.2, 5.2, -10), (10.4, 3.6 + low * .5, 40), (5, 5.4, 70)):
            q = at(rot([(x - .42, y + .1), (x, y - .1), (x + .42, y + .08)], x, y, turn))
            page.thread(q[0], q[1], rgb(lint) * .86, 1)
            page.thread(q[1], q[2], rgb(lint) * .86, 1)
        return
    wet, dry = ('#8a6f54', '#75593f') if dark else ('#5a412d', '#72543a')
    for x, y, a, b, col in ((3.3, 6.7, 1.6, .95, wet), (8.3, 6.9, 2.1, .8, wet), (5.6, 4.6 + low * .5, .85, .6, dry),
                            (10.9, 4.7 + low * .3, .7, .85, dry), (2.7, 4.2 + low, .5, .42, dry)):
        blob(x, y, a, b, rgb(col))
    for x, y, turn in ((6.6, 2.5 + low * 1.1, -28), (9, 5.3, 35), (4.3, 5.6, 60)):
        page.lay(at(rot([(x - .75, y), (x, y - .2), (x + .75, y), (x, y + .2)], x, y, turn)), '#7f9c4d', .3, .3)


def stubble(page, at, shape, c):
    """삐뚤빼뚤 깎은 자국과 못 깎고 남은 털 한 뭉치"""
    r, y0 = np.random.default_rng(6), 5.9 if shape == 'noodle' else 5.2
    col = mix(c['thread'], c['wool'], .25) if bright(c['wool']) < .6 else rgb('#b98f78')
    for x in np.arange(2.9, 11.6, .95):
        y = y0 + r.uniform(-.95, .9)
        page.thread(*at([(x, y), (x + r.uniform(.3, .6), y + r.uniform(-.25, .25))]), col, 1)
    x, y = SHAPES[shape]['tuft']
    tuft = [(-1, .25), (-1.05, -.6), (-.4, -1.15), (.2, -.85), (.75, -1.1), (1.15, -.3), (.9, .4), (0, .6)]
    page.lay(at(smooth([(x + a, y + b) for a, b in tuft])), c['wool'])


def draw_sheep(page, shape, color, state, pose):
    c, p, angle = COLORS[color], parts(shape, state == 'shorn', **pose), pose.get('angle', 0)
    wool, face, leg_color = tone(c, state)
    place = lambda q: (rot(q, *MIDDLE, angle) - MIDDLE) * UNIT + CENTER
    on_body, on_face = lambda q: place(p['trunk'](q)), lambda q: place(p['face'](q))
    for i, leg in enumerate(p['legs']):
        page.lay(place(leg), leg_color * (.82 if i < 2 else 1))
        if state == 'dirty' and i > 1:
            a, b, d, e = leg
            page.lay(place([e + (a - e) * .42 - [.1, 0], d + (b - d) * .3 + [.1, 0], d + [.12, .06], e + [-.12, .06]]), '#4f3927', .5, .3)
    page.lay(place(p['tail']), wool)
    body = page.lay(place(p['body']), wool)
    if state == 'shorn':
        stubble(page, on_body, shape, c)
    else:
        page.r = np.random.default_rng(11)  # 바느질이 컷마다 흔들리지 않게
        page.sew(body, rgb(c['thread']) * (.8 if state == 'dirty' and bright(c['wool']) > .5 else 1), UNIT * .62, 2, 7, 5)
        if state != 'fluffy':
            grime(page, on_body, shape, c['wool'], state)
    if state == 'dirty':  # 배에서 풀린 실
        q = on_body([(6.2, 7.9), (6, 8.5), (6.35, 9), (6.1, 9.45)])
        for a, b in zip(q, q[1:]):
            page.thread(a, b, rgb(c['thread']), 1)
    page.lay(place(p['head']), face)
    page.lay(place(p['ear']), face * c['ear'])
    page.thread(*place(p['ear_stitch']), rgb('#f3e3d2'), 2)
    if state == 'dirty':
        x, y = SHAPES[shape]['eye']
        for dx, dy, a in ((-1.25, 1.45, .5), (-.95, -1, .3)):
            page.lay(on_face(ell(x + dx, y + dy, a, a * .8)), '#5a412d' if bright(c['face']) > .45 else '#8a6f54', .3, .2)
    x, y = place(p['eye'])[0]
    turn = sum(pose.get(k, 0) for k in ('angle', 'neck', 'lean', 'head'))
    if pose.get('shut'):
        dx, dy = rot([(4, 0)], 0, 0, turn)[0]
        page.thread((x - dx, y - dy), (x + dx, y + dy), rgb(c['eye']), 2)
    else:
        page.bead(x, y, 3.4, c['eye'])
        if state == 'dirty':
            half_shut(page, x, y, face, 8, turn)


# ---- 삐진 양: 돌아다니지 않고 한자리에 있다 ----

SULK = {'sulk': (0, False), 'sulk_flick1': (26, False), 'sulk_flick2': (-26, False), 'sulk_peek': (0, True)}  # 꼬리 기울기, 쳐다보는지
BACK_HEAD = dict(lump=1.5, loaf=1.4)  # 등 돌린 머리의 높이
TURNED = .75  # 쳐다볼 때 머리가 옮겨 가는 거리


def draw_sulk(page, shape, color, tail, peek):
    c = COLORS[color]
    wool, face, leg = tone(c, 'sulky')
    at = lambda p: (pts(p) - MIDDLE) * UNIT + CENTER

    def body(p):
        m = page.lay(at(p), wool)
        page.r = np.random.default_rng(11)
        page.sew(m, rgb(c['thread']), UNIT * .62, 2, 7, 5)

    def tail_at(x, y, p):
        page.lay(at(rot(smooth([(x + a, y + b) for a, b in p]), x, y, tail)), np.clip(wool * 1.07, 0, 1))

    if shape == 'noodle':  # 엉덩이를 보이고 엎드려 목을 바닥에 늘어뜨린다
        x, y = 13.2, 8.55
        page.lay(at(smooth([(x + a, y + b) for a, b in ((-1.3, -.9), (.3, -1.35), (1.8, -.7), (2.6, .3), (2.4, 1.2), (.8, 1.6), (-1.2, 1.3))])), face)
        for x0 in (2.1, 6.6):
            page.lay(at(smooth([(x0, 9.25), (x0 + 1.7, 9.25), (x0 + 1.8, 10.35), (x0 - .1, 10.35)])), leg)
        body(smooth([(1.7, 9.7), (1, 8), (1.5, 6.1), (2.8, 4.9), (4.2, 4.9), (5.3, 4.3), (6.9, 4.7), (8, 5.8), (9, 7), (10.4, 7.4), (12, 7.1),
                     (13.3, 7.2), (13.6, 8.1), (13, 9.2), (11.6, 9.9), (9.4, 10), (6, 10.1), (3.4, 10.1)]))
        page.lay(at(smooth([(12, 7.6), (12.9, 7.4), (13.4, 8.3), (13.3, 9.6), (12.6, 9.9), (12, 8.9)])), face * c['ear'])
        tail_at(4.1, 6.5, [(-.5, .1), (.4, -.1), (.9, .9), (.6, 2), (-.2, 2.1), (-.8, 1.2)])
        ex, ey = at([(x + 1.15, y)])[0]
        if peek:
            page.bead(ex, ey, 3.4, c['eye'])
            half_shut(page, ex, ey, face, 6)
        else:
            m = np.zeros((page.h, page.w), np.float32)
            arc = [((ex - 4.5 + 9 * t) * 16, (ey - 1 + 3.2 * math.sin(math.pi * t)) * 16) for t in np.linspace(0, 1, 9)]
            cv2.polylines(m, [np.int32(arc)], False, 1., 2, cv2.LINE_AA, 4)
            page.im = page.im * (1 - m[..., None] * .9) + rgb(c['eye']) * m[..., None] * .9
        return

    # 등을 돌리고 앉아 있다
    x, y, box = 6.5, BACK_HEAD[shape], shape == 'loaf'
    for x0 in (3.9, 9.1):
        page.lay(at([(x0 - .7, 8.8), (x0 + .7, 8.8), (x0 + .75, 10.3), (x0 - .75, 10.35)]), leg)
    dx = TURNED if peek else 0
    for side in (-1,) if peek else (-1, 1):
        ex = x + side * 1.75 + dx
        ear = [(-.3, -.5), (1.1, -.35), (1.5, .35), (.8, .75), (-.2, .35)]
        page.lay(at(smooth([(ex + side * a, y + b) for a, b in ear])), face * c['ear'])
    head = pts([(-2.1, -1.5), (2, -1.7), (2.1, 1.9), (-2, 1.9)]) if box else \
        smooth([(-2, 1.2), (-1.9, -.6), (-.9, -1.7), (.9, -1.7), (1.9, -.6), (2, 1.2), (0, 2)])
    page.lay(at(head + np.float32([x + dx, y])), face)
    if peek:
        nose = pts([(.6, -.7), (2.7, -.6), (2.65, 1.2), (.6, 1.3)]) if box else smooth([(.2, -.75), (2, -.35), (2.6, .35), (2.3, 1.15), (.3, 1.35)])
        page.lay(at(nose + np.float32([x + dx, y])), face)
        ex, ey = at([(x + dx + 1.15, y)])[0]
        page.bead(ex, ey, 3.4, c['eye'])
        half_shut(page, ex, ey, face, 20)
    body(pts([(2.3, 2.7), (10.8, 2.5), (11, 9.8), (2.1, 9.9)]) if box else
         smooth([(1.9, 7.2), (1.7, 5.1), (2.9, 3.4), (4.3, 3), (5.6, 2.1), (7.6, 2.2), (8.8, 3), (10.3, 3.5), (11.3, 5.2), (11.1, 7.3), (10.2, 9.3),
                 (8, 9.95), (5, 9.95), (2.9, 9.3)]))
    tail_at(x, 6.3, [(-.5, -.1), (.45, -.15), (.85, 1.1), (.6, 2.3), (-.1, 2.6), (-.75, 2.1), (-.85, 1)])


# ---- 옷: 따로 그려서 render.ts가 컷마다 머리와 발에 얹는다 ----

CLOTHES = dict(green='#5f8f5a', mustard='#d9a93f', navy='#41588a', pink='#d98a9c', purple='#8670a8', sky='#7fb2d0', rainbow=None)
RAINBOW = ('#cf6158', '#dd9148', '#e2c257', '#6f9f62', '#5f8dba', '#8b70a9')
CREAM = '#f1ead9'
HAT_SIZE, HAT_AT = 52, (26, 36)  # 그림 크기와, 머리에 닿는 자리
SOCK_SIZE, SOCK_AT, SOCK_LONG = 28, (14, 21), 1.4  # 발바닥 자리와 양말 길이(칸)
SOCKS = ('far1', 'far2', 'slipped', 'near')  # 다리 순서대로. 한 짝은 흘러내렸다


def draw_hat(page, color):
    at = lambda p: pts(p) * UNIT + CENTER
    dome = smooth([(-1.62, -.45), (-1.45, -1.55), (-.75, -2.25), (.1, -2.45), (.95, -2.1), (1.5, -1.4), (1.62, -.45)], 8)
    if color == 'rainbow':
        page.lay(at(dome), RAINBOW[0])
        for y, col in zip((-1.95, -1.4, -.95), RAINBOW[1:]):
            page.lay(at([(x, max(b, y)) for x, b in dome]), col, .4, .25)
        band = RAINBOW[4]
    else:
        page.lay(at(dome), CLOTHES[color])
        band = np.clip(rgb(CLOTHES[color]) * 1.22, 0, 1)
    page.lay(at([(-1.85, -.75), (1.8, -.8), (1.85, .12), (-1.8, .2)]), band, .6, .4)
    for x in (-1.35, -.65, .05, .75, 1.4):
        page.thread(*at([(x, -.55), (x + .05, -.05)]), rgb(CREAM), 2)


def draw_sock(page, color, i):
    at = lambda p: pts(p) * UNIT + CENTER
    slipped, far = i == 2, i < 2
    top = -.9 if slipped else -SOCK_LONG
    q = pts([(-.66, top), (.66, top), (.72, .1), (-.72, .12)])
    if color == 'rainbow':
        for k in range(3):
            page.lay(at([q[0] + (q[3] - q[0]) * k / 3, q[1] + (q[2] - q[1]) * k / 3, q[2], q[3]]), RAINBOW[(k * 2 + i) % 6], .4, .3)
        cuff = RAINBOW[(i + 4) % 6]
    else:
        page.lay(at(q), rgb(CLOTHES[color]) * (.86 if far else 1), .4, .4)
        cuff = np.clip(rgb(CLOTHES[color]) * (1.05 if far else 1.22), 0, 1)
    h = .55 if slipped else .34
    page.lay(at([(-.8, top), (.8, top), (.8, top + h), (-.8, top + h)]), cuff, .4, .35)


# ---- 말풍선: 흰 펠트 조각에 글자를 수놓는다 ----

SAY = dict(fluffy='Freshly committed!', dusty="Where'd ewe go?", dirty='I need a commit...', shorn='Fresh cut!', sulky='Git baa-ck to work!')
FINE = 2  # 글자가 또렷하도록 두 배로 그린다
FONT = OUT.parent / 'font/Gaegu-Bold.ttf'


def bubble_size(state):
    """[그림 너비, 높이, 꼬리 끝의 x, y]"""
    wide = ImageFont.truetype(str(FONT), 27 * FINE).getlength(SAY[state]) / FINE
    w = int((wide + 52) * FINE) // 2 * 2 / FINE
    return [w, 74, w / 2 + 1.5, 65]


def draw_bubble(page, state):
    z, say, w, h = FINE, SAY[state], page.w, page.h
    m, high, middle, white = 7 * z, 45 * z, w / 2, rgb('#f3efe5')
    page.r = np.random.default_rng(4)
    page.lay([(middle - 9 * z, m + high - 6 * z), (middle + 9 * z, m + high - 5 * z), (middle + 3 * z, m + high + 13 * z)], white * .97, 1.2, .8)
    k, edge = 17 * z, []
    for x, y, start in ((w - m - k, m + k, -90), (w - m - k, m + high - k, 0), (m + k, m + high - k, 90), (m + k, m + k, 180)):
        edge += [(x + k * math.cos(math.radians(start + a)), y + k * math.sin(math.radians(start + a))) for a in range(0, 91, 15)]
    wobble = np.random.default_rng(len(say)).normal(0, .7, (len(edge), 2)).astype(np.float32)
    page.sew(page.lay(pts(edge) + wobble, white, 1.6, 1), rgb('#b9ab94'), 5 * z, 3, 11, 9)

    ink = Image.new('L', (w, h))
    ImageDraw.Draw(ink).text((middle, m + high / 2), say, font=ImageFont.truetype(str(FONT), 27 * z), fill=255, anchor='mm')
    t = np.asarray(ink, np.float32) / 255
    page.im = page.im * (1 - page.shift(t, 1.2, 2, 1.1)[..., None] * .3)
    ply = .5 + .5 * np.sin((page.xx * .55 + page.yy) * 2 * math.pi / 5)  # 비스듬한 실의 결
    soft = cv2.GaussianBlur(t, (0, 0), 1.6)
    light = (cv2.Sobel(soft, cv2.CV_32F, 1, 0) + cv2.Sobel(soft, cv2.CV_32F, 0, 1) * 1.3) * .16
    thread = np.clip(rgb('#4a3a33') * (.82 + .42 * ply + light)[..., None], 0, 1)
    page.im = page.im * (1 - t[..., None]) + thread * t[..., None]


def wear(shape, name):
    """그 컷에서 모자 자리 [x, y, 기울기]와 양말 네 짝의 자리 [x, y, 기울기, 길이]. 그림 안의 픽셀"""
    n = lambda *v: [round(float(x), 2) for x in v]
    px = lambda p: (pts(p) - MIDDLE) * UNIT + CENTER
    if name in SULK:
        feet = (3, 7.5) if shape == 'noodle' else (3.9, 9.1)
        x, y, tilt = (13.3, 7.2, 16) if shape == 'noodle' else (6.5 + (TURNED if SULK[name][1] else 0), BACK_HEAD[shape] - .75, -5)
        return dict(hat=n(*px([(x, y)])[0], tilt), socks=[None, None, *(n(*px([(f, 10.3)])[0], 0, .6) for f in feet)])
    pose = POSES[name]
    p, angle = parts(shape, **pose), pose.get('angle', 0)
    place = lambda q: px(rot(q, *MIDDLE, angle))
    a, b = place(p['hat'])
    socks = []
    for leg in p['legs']:
        top, foot = (leg[0] + leg[1]) / 2, (leg[2] + leg[3]) / 2
        near = p['body'][np.abs(p['body'][:, 0] - foot[0]) < 1.5]
        belly = near[:, 1].max() if len(near) else p['body'][:, 1].max()  # 몸이 내려오면 양말도 그만큼만 보인다
        long = min(1, max(.3, (foot[1] - belly + .1) / SOCK_LONG))
        lean = math.degrees(math.atan2(top[0] - foot[0], foot[1] - top[1]))
        socks.append(n(*place([foot])[0], lean + angle, long))
    return dict(hat=n(*a, math.degrees(math.atan2(b[1] - a[1], b[0] - a[0]))), socks=socks)


def cutout(page, draw):
    """흰 바탕과 검은 바탕에 그려서 그림자까지 투명하게 떼어낸다"""
    on = []
    for bg in (1., 0.):
        page.im, page.n = np.full((page.h, page.w, 3), bg, np.float32), 0
        draw()
        on.append(np.clip(page.im, 0, 1))
    a = np.clip(1 - (on[0] - on[1]).mean(2, keepdims=True), 0, 1)
    return Image.fromarray((np.dstack([np.clip(on[1] / np.maximum(a, 1e-3), 0, 1), a]) * 255).astype(np.uint8))


def visitor(night):
    """나비(날개 편 컷, 반 접은 컷, 접은 컷) 또는 반딧불이(밝게, 보통, 어둡게)"""
    strip, page = Image.new('RGBA', (44 * 3, 44)), Page(88, 88)
    for j in range(3):
        def butterfly():
            a = (1, .62, .28)[j]
            for sg, col in ((1, '#e59a3f'), (-1, '#d9852f')):
                top, low = [(10, 44), (26, 36), (31, 50), (18, 63)], [(19, 65), (21, 77), (8, 80)]
                page.lay(smooth([(44, 68), *((44 + sg * x * a, y) for x, y in top)]), col, .5, .45)
                page.lay(smooth([(44, 68), *((44 + sg * x * a, y) for x, y in low)]), '#f0bd62', .5, .45)
            page.lay(ell(44, 64, 2.6, 13), '#4b3a30', .5, .45)

        def firefly():
            page.lay(ell(44, 72, 8, 5.5), '#5a4a3a', .5, .45)
            page.lay(ell(37, 71, 6, 5), '#f7e36a', .5, .45)
            page.lay(ell(45, 64, 7, 3.5), '#c9cddb', .5, .45)

        im = cutout(page, firefly if night else butterfly).resize((44, 44), Image.LANCZOS)
        if night:
            yy, xx = np.mgrid[0:44, 0:44]
            glow = np.zeros((44, 44, 4), np.uint8)
            glow[..., :3] = 255, 236, 120
            glow[..., 3] = np.clip(1 - np.hypot(xx - 18, yy - 35) / (19, 15, 9)[j], 0, 1) ** 1.6 * (200, 150, 70)[j]
            im = Image.alpha_composite(Image.fromarray(glow), im)
        strip.paste(im, (44 * j, 0))
    return strip


# ---- 움직임: 공통행동 셋과 고유행동. 걷기는 render.ts가 사이에 넣는다 ----

FRAME = 90  # 기본 한 컷, ms
STAND = 5.15 * UNIT  # 서 있을 때 땅에서 몸 중심까지


class Move:
    """컷마다 [걸리는 ms, x, y, 기울기, 그림, 땅에서 뜬 높이]. 자리는 시작한 곳에 서 있을 때의 몸 중심에서 잰다"""

    def __init__(self, shape):
        self.shape, self.x, self.frames, self.fly = shape, 0., [], []

    def add(self, pose, n=1, turn=0., up=0., ms=None, dx=0., y=None):
        self.frames.append([round(ms or FRAME * n, 1), round(self.x + dx, 1), round(-up if y is None else y, 1), round(turn, 1), pose, round(up, 1)])

    def many(self, *steps):
        for pose, n in steps:
            self.add(pose, n)
        return self

    def now(self):
        return sum(f[0] for f in self.frames)


def graze(shape):
    a, b, c, d = ('dip1', 'dip2', 'dip4', 'dip3') if shape == 'noodle' else ('bow1', 'bow1', 'bow2', 'bow3')
    return Move(shape).many(('stand', 5), (a, 2), (b, 2), *((c, 7), (d, 3)) * 3, (c, 4), (b, 2), (a, 2), ('stand', 6))


def run(shape):
    m = Move(shape).many(('crouch', 2))
    for i in range(STRIDE * 3):
        m.add(f'run{i % STRIDE}', up=6 if i % STRIDE > 6 else 0, ms=50)
        m.x += RUN
    for dx, turn in ((9, -3), (7, -5), (5, -5), (3, -4), (2, -2)):  # 끼익
        m.x += dx
        m.add('skid', turn=turn, ms=60)
    return m.many(('skid', 4), ('stand', 9), ('blink', 2), ('stand', 7))


def jump(shape):
    m = Move(shape)
    for _ in range(2):
        m.many(('stand', 3), ('crouch', 2), ('crouch' if shape == 'loaf' else 'squash', 2))
        for i in range(11):
            q = (i + 1) / 12
            m.x += 40 / 11
            m.add('air', up=120 * q * (1 - q), ms=45)
        if shape == 'lump':  # 말랑하게 눌린다
            m.many(('squash', 2), ('crouch', 1)).add('stand', up=2)
            m.many(('crouch', 1), ('stand', 4))
        elif shape == 'loaf':  # 뻣뻣하게 쿵
            for turn in (3, -3, 2, -2, 1):
                m.add('stand', turn=turn, ms=50)
            m.add('stand', 5)
        else:  # 목이 한 박자 늦게 따라온다
            m.many(('crouch', 1), ('nod', 2), ('dip1', 1), ('spring', 2), ('stand', 5))
    return m


def stare(shape):
    return Move(shape).many(('stand', 20), ('blink', 2), ('stand', 18), ('blink', 2), ('stand', 3), ('blink', 2), ('stand', 26))


def rolling(shape, shorn):
    """땅에 닿은 점을 축으로 굴릴 때 각도마다 몸 중심이 오는 자리. 미끄러지지 않는다"""
    p = parts(shape, shorn)
    q, at = np.concatenate([*p['legs'], p['tail'], p['body'], p['head']]) - MIDDLE, {}
    for sign in (1, -1):
        c = np.array([0., -q[:, 1].max()])
        for d in range(206):
            w = rot(q, 0, 0, sign * d) + c
            at[sign * d] = float(c[0]) * UNIT, float(c[1]) * UNIT
            pivot = w[w[:, 1].argmax()]
            c = rot([c], *pivot, sign)[0]
            c[1] -= (rot(q, 0, 0, sign * (d + 1)) + c)[:, 1].max()
    return at


def tumble(shape, shorn=False):
    """휘청하다 엉덩방아를 찧고 발라당 누웠다가, 반동으로 일어난다"""
    m, at = Move(shape), rolling(shape, shorn)
    flat = .93 if shorn else 1  # 털을 깎으면 몸이 머리보다 얇아서, 덜 돌아야 머리와 엉덩이가 땅에 닿는다
    near = {0: 'stand', -45: 'tip45', -90: 'tip90', -135: 'tip135', -180: 'back'}

    def go(a, n=1, pose=None):
        key = min(near, key=lambda q: abs(q - a))
        a *= flat
        low, part = math.floor(a), a % 1
        dx, y = (at[low][i] * (1 - part) + at[low + 1][i] * part for i in (0, 1))
        m.add(pose or near[key], turn=a - key, ms=45 * n, dx=dx, y=y + STAND)

    def ease(a, b, n, how, pose=None):
        for i in range(n):
            go(a + (b - a) * how((i + 1) / n), pose=pose)

    both, rise = lambda t: t * t * (3 - 2 * t), lambda t: 1 - (1 - t) ** 2
    m.add('stand', 12)
    ease(0, 4, 4, both), ease(4, -7, 6, both), go(-7, 3), ease(-7, -2, 4, both), ease(-2, -13, 7, rise), go(-13, 4)
    ease(-13, -90, 10, lambda t: t ** 2.1), go(-86), go(-88), go(-91, 2)
    ease(-91, -180, 11, lambda t: t ** 2.1)
    for a, pose in ((-184, 'sway1'), (-186, 'sway1'), (-184, 'sway1'), (-180, 'back'), (-177, 'sway2'), (-176, 'sway2'),
                    (-178, 'sway2'), (-180, 'back'), (-181.5, 'sway3'), (-181.5, 'sway3'), (-180, 'back')):
        go(a, 2, pose)
    for n, pose in ((20, 'back'), (2, 'back_shut'), (9, 'back'), (2, 'sway3'), (2, 'kick'), (2, 'back'), (2, 'kick'), (14, 'back')):
        go(-180, n * 2, pose)
    ease(-180, -174, 4, both, 'sway2'), ease(-174, -187, 6, both, 'sway1')
    ease(-187, -166, 7, both, 'sway2'), ease(-166, -190, 8, both, 'sway1')
    ease(-190, -92, 13, lambda t: t ** 1.5), go(-90, 3), ease(-90, -8, 11, lambda t: t ** 1.3)
    ease(-8, 4, 3, rise), ease(4, -2, 4, both), ease(-2, 0, 3, both)
    return m.many(('stand', 14), ('blink', 2), ('stand', 5))


def host(shape, night):
    """고개를 들면 나비나 반딧불이가 머리에 앉는다. fly는 [걸리는 ms, x, y, 컷, 기울기, 좌우]"""
    m = Move(shape).many(('stand', 6), ('up1', 2))
    px, py = (parts(shape, **POSES['up2'])['perch'][0] - MIDDLE) * UNIT
    wait, start = 38 if night else 26, m.now()
    m.add('up2', wait)
    fly = lambda ms, x, y, k, turn=0., side=1: m.fly.append(
        [round(ms, 1), round(float(x), 1), round(float(y), 1), k, round(turn), side])
    coming = wait * FRAME - 100
    fly(start, -2000, 0, 0)

    def bezier(a, b, c, d):
        return [(1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * d for t in np.linspace(0, 1, 60)]

    def glide(path, ms, come):
        """윙 하고 매끄럽게 난다. 몸은 가는 쪽을 향한다"""
        p = np.array(path)
        far = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
        dy, dx = np.gradient(p, axis=0).T[::-1]
        way = np.unwrap(np.arctan2(dy, dx)) - (math.pi if come else 0)
        way -= 2 * math.pi * round(way[0] / (2 * math.pi))
        n = round(ms / 50)
        for i in range(n):
            q = (i + 1) / n
            at = (q if q < .75 else 1 - .25 * (1 - (q - .75) / .25) ** 2) if come else q ** 1.4
            a = math.degrees(np.interp(at * far[-1], far, way))
            if come and q > .85:
                a -= 360 * round(a / 360)
            a *= min(1, (1 - q) * 6 if come else q * 6)
            fly(ms / n, *(np.interp(at * far[-1], far, p[:, k]) for k in (0, 1)), (0, 0, 0, 1, 1, 1)[i % 6], a, -1 if come else 1)

    spot = lambda x, y: np.array([px + x, py + y])
    if night:
        c, r = spot(170, -78), 33
        loop = [c + [-r * math.sin(a), r * math.cos(a)] for a in np.linspace(0, 2 * math.pi, 90)]  # 중간에 한 바퀴
        glide([*bezier(spot(400, -70), spot(330, -95), spot(250, -45), loop[0])[:-1], *loop,
               *bezier(loop[0], spot(115, -45), spot(45, -42), spot(0, 0))[1:]], coming, True)
    else:
        a, b, c = spot(330, -95), spot(120, 20), spot(0, 0)
        for i in range(34):
            q = 1 - (1 - i / 34) ** 1.5
            p, w = (1 - q) ** 2 * a + 2 * q * (1 - q) * b + q * q * c, (1 - q) ** .6
            fly(coming / 34, p[0] + 7 * w * math.sin(i * .9), p[1] + 13 * w * math.sin(i * 1.35), i % 2)
    m.many(('up2', 14), ('up2_shut', 2), ('up2', 16), ('up2_shut', 2), ('up2', 3), ('up2_shut', 2), ('up2', 12))
    rest, n = m.now() - sum(f[0] for f in m.fly), 20 if night else 8
    for i in range(n):
        fly(rest / n, px, py, *(((1, 0, 0, 1, 2)[i % 5], 0, -1) if night else (2 if i % 2 else 1,)))
    if night:
        glide(bezier(spot(0, 0), spot(40, -55), spot(170, -20), spot(420, -100)), 2400, False)
    else:
        for i in range(30):
            q = (i + 1) / 30
            fly(70, px + q * 300 + 6 * math.sin(i * .9), py - 115 * q ** .8 + 11 * math.sin(i * 1.3), i % 2)
    return m.many(('up2', 14), ('up2_shut', 2), ('up2', 5), ('up1', 2), ('stand', 6))


def sulk():
    """가만히 있다가 꼬리를 치고, 슬쩍 보고, 한숨을 쉰다. [걸리는 ms, 그림, 세로로 늘어난 정도]"""
    out = []
    add = lambda ms, pose='sulk', tall=1.: out.append([ms, pose, round(tall, 3)])

    def flick(n):
        for _ in range(n):
            add(110, 'sulk_flick1'), add(110, 'sulk_flick2')
        add(90, 'sulk_flick1')

    def breathe(a, b, n, ms):
        for i in range(n):
            q = (i + 1) / n
            add(ms, tall=a + (b - a) * q * q * (3 - 2 * q))

    add(2600), flick(2), add(2200), add(1400, 'sulk_peek'), add(3000)
    breathe(1, 1.025, 8, 110), add(400, tall=1.025), breathe(1.025, .95, 10, 100), add(1300, tall=.95), breathe(.95, 1, 10, 120)  # 한숨
    add(1800), flick(1), add(1600), add(900, 'sulk_peek'), add(350), add(700, 'sulk_peek'), add(1500)
    return out


def moves():
    out = dict(cell=[CELL_W, CELL_H], walk=round(WALK, 3), sulk=sulk(), hat=[HAT_SIZE, *HAT_AT], sock=[SOCK_SIZE, *SOCK_AT],
               bubble={state: dict(say=SAY[state], size=bubble_size(state)) for state in STATES}, shapes={})
    for shape in SHAPES:
        m = dict(graze=graze(shape), run=run(shape), jump=jump(shape))
        if shape == 'noodle':
            m |= dict(own=host(shape, False), own_night=host(shape, True))
        else:
            m['own'] = tumble(shape) if shape == 'loaf' else stare(shape)
            if shape == 'loaf':
                m['own_shorn'] = tumble(shape, True)
        for sheet, move in m.items():
            missing = {f[4] for f in move.frames} - {*SHEETS[shape]['base'], *SHEETS[shape][sheet.split('_')[0]]}
            assert not missing, (shape, sheet, missing)
        if shape == 'noodle':  # 모자를 쓰면 나비가 모자 꼭대기에 앉는다
            p = parts(shape, **POSES['up2'])
            a, b = p['hat']
            top = a + rot([(.1, -2.4)], 0, 0, math.degrees(math.atan2(b[1] - a[1], b[0] - a[0])))[0]
            out['on_hat'] = [round(float(v), 1) for v in (top - p['perch'][0]) * UNIT]
        out['shapes'][shape] = dict(
            sheets={**SHEETS[shape], 'sulk': [*SULK]}, wear={k: wear(shape, k) for k in dict.fromkeys(sum(SHEETS[shape].values(), [*SULK]))},
            moves={k: dict(advance=round(v.x, 1), frames=v.frames, **({'fly': v.fly} if v.fly else {})) for k, v in m.items()})
    return out


# ---- 저장 ----

def save(im, path, quality):
    path = OUT / path
    path.parent.mkdir(parents=True, exist_ok=True)
    # 그림자가 있어서 투명도가 용량의 반이다. 50으로 낮춰도 눈에 보이는 차이가 없다
    im.save(path, 'WEBP', quality=quality, alpha_quality=50, method=6)


def make(job):
    cv2.setNumThreads(1)
    kind, *rest = job
    if kind == 'background':
        name, night = rest
        save(background(name, night), f'background/{name}_{"night" if night else "day"}.webp', 78)
    elif kind == 'visitor':
        save(visitor(rest[0]), f'{"firefly" if rest[0] else "butterfly"}.webp', 90)
    elif kind == 'clothes':
        color = rest[0]
        for name, size, (x, y), draw in (('hat', HAT_SIZE, HAT_AT, draw_hat), *((f'sock_{s}', SOCK_SIZE, SOCK_AT, lambda p, c, i=i: draw_sock(p, c, i)) for i, s in enumerate(SOCKS))):
            page = Page(CELL_W, CELL_H)  # 작은 종이에 그리면 천 결 때문에 한쪽으로 밀린다
            left, top = int(CENTER[0]) - x, int(CENTER[1]) - y
            save(cutout(page, lambda: draw(page, color)).crop((left, top, left + size, top + size)), f'clothes/{name}_{color}.webp', 80)
    elif kind == 'bubble':
        w, h = bubble_size(rest[0])[:2]
        page = Page(int(w * FINE), h * FINE)
        save(cutout(page, lambda: draw_bubble(page, rest[0])), f'bubble/{rest[0]}.webp', 62)
    else:
        state, shape, color = rest
        page, done = Page(CELL_W, CELL_H), {}
        for sheet, names in ({'sulk': [*SULK]} if state == 'sulky' else SHEETS[shape]).items():
            if not names:
                continue
            strip = Image.new('RGBA', (CELL_W * len(names), CELL_H))
            for j, name in enumerate(names):
                if name not in done:
                    done[name] = cutout(page, lambda: draw_sulk(page, shape, color, *SULK[name]) if state == 'sulky'
                                        else draw_sheep(page, shape, color, state, POSES[name]))
                strip.paste(done[name], (j * CELL_W, 0))
            save(strip, f'sheep/{shape}_{color}/{state}/{sheet}.webp', 58 if shape == 'loaf' else 74)  # 네모 양은 컷이 많아서 더 줄인다


if __name__ == '__main__':
    only = sys.argv[1:] or [*STATES, 'clothes', 'bubble', 'background', 'moves']
    jobs = [('sheep', state, s, c) for state in STATES if state in only for s in SHAPES for c in COLORS]
    if 'clothes' in only:
        jobs += [('clothes', c) for c in CLOTHES]
    if 'bubble' in only:
        jobs += [('bubble', state) for state in STATES]
    if 'background' in only:
        jobs += [('background', n, night) for n in SUN for night in (False, True)] + [('visitor', False), ('visitor', True)]
    with ProcessPoolExecutor(6) as pool:
        list(pool.map(make, jobs))
    if 'moves' in only:
        (OUT / 'moves.json').write_text(json.dumps(moves(), separators=(',', ':')) + '\n', encoding='utf-8', newline='\n')
