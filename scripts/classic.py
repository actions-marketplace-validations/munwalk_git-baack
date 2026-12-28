"""ewe-did-it의 그림을 줄여 assets/classic에 넣는다. 들판, 구름, 나비, 그리고 용량이 큰 꼬질과 삐짐 양이다.

py scripts/classic.py C:/ewe-did-it   (Pillow 필요)
"""
import sys
from pathlib import Path

from PIL import Image

SOURCE = Path(sys.argv[1]) / 'web' / 'public'
OUT = Path(__file__).parent.parent / 'assets' / 'classic'

# 이름은 src/meadow.ts와 같다. 뭉게구름(cloud)은 green 위에 구름을 따로 띄운다
MEADOWS = dict(
    cherry='spring_a', wildflower='spring_b', sprout='spring_c', canola='spring_d',
    green='summer_a', forest='summer_b', daisy='summer_d',
    colorful='autumn_a', maple='autumn_b', ginkgo='autumn_c', brown='autumn_d',
    snow='winter_a', frost='winter_b', christmas='winter_c', sunset='winter_d',
)


def save(image, path, **options):
    path.parent.mkdir(parents=True, exist_ok=True)
    image.save(path, 'WEBP', method=6, **options)
    print(path.relative_to(OUT), path.stat().st_size)


for name, file in MEADOWS.items():
    for time in ('day', 'night'):
        picture = Image.open(SOURCE / 'meadow' / f'{file}_{time}_wide.webp').convert('RGB')
        # 데이지는 꽃이 많아 용량이 커서 조금 더 줄인다
        quality = 45 if name == 'daisy' else 60
        save(picture.resize((1260, 454), Image.LANCZOS), OUT / 'meadow' / f'{name}_{time}.webp', quality=quality)

for n in (1, 2):
    cloud = Image.open(SOURCE / 'fx' / f'cloud{n}.webp').convert('RGBA')
    save(cloud.resize((200, 106), Image.LANCZOS), OUT / 'fx' / f'cloud{n}.webp', quality=70)

# 가로 7컷(날개를 내린 것부터 접은 것까지), 세로 세 가지 색
wings = Image.open(SOURCE / 'fx' / 'butterfly.webp').convert('RGBA')
for name, row in (('yellow', 1), ('sky', 2)):
    strip = wings.crop((0, 120 * row, 840, 120 * row + 120)).resize((448, 64), Image.LANCZOS)
    save(strip, OUT / 'fx' / f'butterfly_{name}.webp', quality=65)

for state in ('dirty', 'sulky'):
    sheep = Image.open(SOURCE / 'sheep' / f'idle_{state}.webp').convert('RGBA')
    save(sheep, OUT / 'sheep' / f'idle_{state}.webp', quality=50, alpha_quality=80)
