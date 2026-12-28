import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { BACKGROUNDS } from '../src/background.ts';
import { FLOCK, SHAPES } from '../src/flock.ts';
import { CLOTHES, STATES } from '../src/sheep.ts';
import { COLORS, SAY } from '../src/styles/classic/render.ts';
import { loadAssets } from '../src/styles/felt/assets.ts';
import { COMMON, type Scene, commonOn, render, talks, timeline } from '../src/styles/felt/render.ts';

const root = join(import.meta.dirname, '..');
const assets = loadAssets(join(root, 'assets'));
const scene = (over: Partial<Scene> = {}): Scene => ({
  breed: { shape: 'lump', wool: 'milky' },
  background: 'field',
  common: 'graze',
  night: false,
  state: 'fluffy',
  clothes: [],
  color: 'navy',
  ...over,
});
// 용량은 옷을 다 입었을 때 가장 크고, 배경은 hill이 가장 크다
const everyScene = FLOCK.flatMap((breed) =>
  STATES.flatMap((state) =>
    COMMON.flatMap((common) =>
      [false, true].map((night) => scene({ breed, common, night, state, background: 'hill', clothes: CLOTHES, color: 'rainbow' })),
    ),
  ),
);
const everyBackground = BACKGROUNDS.flatMap((background) =>
  COLORS.map((color) => scene({ breed: { shape: 'loaf', wool: 'milky' }, background, color, common: 'run', clothes: CLOTHES })),
);

test('공통행동은 날마다 돌아가며 나온다', () => {
  const days = ['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31'].map(commonOn);
  expect(new Set(days.slice(0, 3)).size).toBe(3);
  expect(days[3]).toBe(days[0]);
});

describe.each(SHAPES)('%s의 움직임', (shape) => {
  const scenes = COMMON.flatMap((common) =>
    (['fluffy', 'dirty', 'shorn'] as const).flatMap((state) =>
      [false, true].map((night) => scene({ breed: { shape, wool: 'milky' }, common, night, state })),
    ),
  );

  test('밖에서 들어와 밖으로 나가고, 중간에 순간이동하지 않는다', () => {
    for (const s of scenes) {
      const { sheep } = timeline(s, assets.moves);
      expect(sheep[0]![1]).toBeLessThan(0);
      expect(sheep.at(-1)![1]).toBeGreaterThan(830 + 100);
      sheep.slice(1).forEach(([, x, y], i) => {
        const [, beforeX, beforeY] = sheep[i]!;
        expect(Math.hypot(x - beforeX, y - beforeY), `${s.common} ${i}`).toBeLessThan(25);
      });
    }
  });

  test('나비와 반딧불이는 noodle에게만 오고, 양이 떠나기 전에 떠난다', () => {
    for (const s of scenes) {
      const { sheep, bug } = timeline(s, assets.moves);
      const sum = (frames: readonly (readonly [number, ...unknown[]])[]) => frames.reduce((a, [ms]) => a + ms, 0);
      expect(bug.length > 0).toBe(shape === 'noodle');
      expect(sum(bug)).toBeLessThan(sum(sheep));
    }
  });
});

describe('상태와 옷', () => {
  test.each(SHAPES)('삐진 %s는 가운데에서 움직이지 않고, 가끔 쳐다본다', (shape) => {
    const { sheep, bug } = timeline(scene({ breed: { shape, wool: 'milky' }, state: 'sulky' }), assets.moves);
    expect(new Set(sheep.map(([, x, y]) => `${x} ${y}`)).size).toBe(1);
    expect(sheep.some(([, , , , pose]) => pose === 'sulk_peek')).toBe(true);
    expect(bug).toEqual([]);
  });

  test('꼬질하면 더 천천히 걷는다', () => {
    const length = (state: Scene['state']) => timeline(scene({ state }), assets.moves).sheep.reduce((sum, [ms]) => sum + ms, 0);
    expect(length('dirty')).toBeGreaterThan(length('fluffy'));
  });

  test('모자를 쓰면 나비가 더 높이 앉는다', () => {
    const highest = (clothes: Scene['clothes']) =>
      timeline(scene({ breed: { shape: 'noodle', wool: 'milky' }, clothes }), assets.moves).bug.map(([, , y]) => y);
    const bare = highest([]);
    highest(['hat']).slice(2, -1).forEach((y, i) => expect(y).toBeLessThan(bare[i + 2]!));
  });

  test('받은 옷만 입는다', () => {
    const worn = (clothes: Scene['clothes']) => {
      const svg = render(scene({ clothes }), assets);
      return [svg.includes('href="#h"'), svg.includes('href="#k0"')];
    };
    expect(worn([])).toEqual([false, false]);
    expect(worn(['hat'])).toEqual([true, false]);
    expect(worn(CLOTHES)).toEqual([true, true]);
  });
});

describe('말풍선', () => {
  test('classic과 같은 말을 한다', () => {
    for (const state of STATES) expect(assets.moves.bubble[state].say).toBe(SAY[state]);
  });

  test('걸을 때만 한두 번 나오고, 그림 밖으로 나가지 않는다', () => {
    for (const shape of SHAPES)
      for (const state of ['fluffy', 'dusty', 'dirty', 'shorn'] as const)
        for (const common of COMMON) {
          const { sheep } = timeline(scene({ breed: { shape, wool: 'milky' }, common, state }), assets.moves);
          const times = talks({ state }, sheep);
          expect([1, 2]).toContain(times.length);
          const half = assets.moves.bubble[state].size[0] / 2;
          const head = assets.moves.shapes[shape].wear['stand']!.hat[0] - 118;
          let now = 0;
          for (const [ms, x, , , pose] of sheep) {
            if (times.some(([from, to]) => now + ms > from && now < to)) {
              expect(pose).toMatch(/^walk/);
              expect(x + head - half).toBeGreaterThan(-10);
              expect(x + head + half).toBeLessThan(830);
            }
            now += ms;
          }
        }
  });

  test('삐지면 쳐다볼 때 말한다', () => {
    const { sheep } = timeline(scene({ state: 'sulky' }), assets.moves);
    const [[from] = [0]] = talks({ state: 'sulky' }, sheep);
    let now = 0;
    const pose = sheep.find(([ms]) => (now += ms) > from)?.[4];
    expect(pose).toBe('sulk_peek');
  });
});

describe('SVG', () => {
  test('모든 양, 상태, 행동, 배경이 옷을 다 입어도 낮과 밤 모두 200KB 이하이고 바깥 파일과 스크립트가 없다', () => {
    for (const s of [...everyScene, ...everyBackground]) {
      const svg = render(s, assets);
      const label = JSON.stringify(s);
      expect(Buffer.byteLength(svg), label).toBeLessThanOrEqual(200_000);
      expect(/NaN(?=[px,%])|undefined|<script|href="(?!data:image\/webp;base64,|#[hk])/.test(svg), label).toBe(false);
    }
  }, 30_000);

  test('같은 입력이면 같은 SVG', () => {
    const input = scene({ breed: { shape: 'noodle', wool: 'inky' }, night: true, state: 'dirty', clothes: CLOTHES });
    expect(render(input, loadAssets(join(root, 'assets')))).toBe(render(input, assets));
  });

  test('밤에 어둡게 하는 필터는 창(안쪽 svg)이 아니라 창을 감싼 g에 건다', () => {
    expect(render(scene({ night: true }), assets)).toMatch(/<g class="r" filter="url\(#n\)"><g class="q"><svg [^>]*><g class="c">/);
  });

  test('움직임을 줄이는 설정이면 멈춰 서 있다', () => {
    expect(render(scene(), assets)).toContain('@media (prefers-reduced-motion:reduce){.x,.r,.c,.s,.b,.w,.q,.t{animation:none}}');
  });
});
